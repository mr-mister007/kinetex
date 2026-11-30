# Kinetix Firestore Security Specification (Login-Free Capability-Scoped Model)

## 1. Data Invariants & Master Source of Truth
- **Master Source of Truth**: `/profiles/{profileId}` is the root profile document keyed by a high-entropy client-generated capability token (`^kinetix_[a-zA-Z0-9_\-]+$`, length 24–128) so the user can use the real Firestore database immediately without Google Sign-In.
- **No Enumeration / No Blanket Lists**: `/profiles/{profileId}` strictly sets `allow list: if false;`. Nobody can enumerate other profiles. Every subcollection `allow list` strictly requires `isValidProfileId(profileId) && resource.data.profileId == profileId` without calling `get()`/`exists()`.
- **Master Gate (Relational Sync)**: Every subcollection single-document operation (`get`, `create`, `update`, `delete`) verifies parent `/profiles/{profileId}` exists (`profileExists(profileId)`).
- **Schema & Temporal Integrity**: Every `create` and `update` passes a strict `isValid[Entity]` blueprint checking exact keys (`hasAll` + `hasOnly`), string `.size()` limits, numeric bounds, immutable `profileId`/`createdAt`, `request.time` server timestamps, and action-scoped `affectedKeys().hasOnly(...)` on updates.

## 2. Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Profile Collection Enumeration**: `LIST /profiles` -> DENIED (`allow list: if false`).
2. **Short/Guessable Profile ID**: `CREATE /profiles/user1` (under 24 chars or missing `kinetix_` prefix) -> DENIED (`isValidProfileId`).
3. **Profile ID Mismatch**: `CREATE /profiles/kinetix_aaaa1111bbbb2222cccc` with `{ profileId: "kinetix_other..." }` -> DENIED.
4. **Shadow Field Injection**: `CREATE /profiles/...` with ghost key `{ isAdmin: true }` -> DENIED (`hasOnly`).
5. **Immutable Field Tampering**: `UPDATE /profiles/...` modifying `createdAt` or `profileId` -> DENIED.
6. **Forged Timestamp**: `CREATE /profiles/.../meals/m1` with non-server `createdAt` -> DENIED (`request.time`).
7. **Orphaned Subcollection Write**: `CREATE /profiles/kinetix_nonexistent12345678/meals/m1` -> DENIED (Master Gate `profileExists`).
8. **ID Poisoning**: `CREATE /profiles/.../meals/../../../etc` or >128-char ID -> DENIED (`isValidId`).
9. **Oversized String Exhaustion**: `CREATE /profiles/.../meals/m1` with 500-char `name` -> DENIED (`.size() <= 120`).
10. **Value Poisoning on Update**: `UPDATE /profiles/.../weights/2026-11-30` setting `weightKg: -50` or string -> DENIED (`isValidWeightEntry`).
11. **Zero/Out-of-Range Water Injection**: `CREATE /profiles/.../waterLogs/w1` with `amountMl: 999999` or `0` -> DENIED.
12. **Unscoped Subcollection List**: `LIST /profiles/.../meals` without matching `resource.data.profileId == profileId` -> DENIED.
