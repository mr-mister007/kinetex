import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  BLUEPRINT_LIMITS,
  generateProfileId,
  isValidProfileIdFormat,
  makeSafeDocId,
  sanitizeCompletedWorkoutPayload,
  sanitizeMealPayload,
  sanitizeUserProfileFields,
  sanitizeWeightPayload,
} from './src/utils/firestoreSanitizers.ts';

const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { properties: Record<string, { maxLength?: number }> }>;
  firestore: Record<string, { schema: { $ref: string } }>;
};

test('firestore.rules enforces default-deny safety net and rules_version 2', () => {
  assert.match(rulesSource, /rules_version\s*=\s*'2';/);
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules secures every collection declared in firebase-blueprint.json', () => {
  const expectedMatches = [
    'match /profiles/{profileId}',
    'match /meals/{mealId}',
    'match /waterLogs/{logId}',
    'match /weights/{weightId}',
    'match /workouts/{workoutId}',
    'match /planDays/{planDayId}',
    'match /groceryChecks/{groceryId}',
  ];
  for (const m of expectedMatches) {
    assert.ok(rulesSource.includes(m), `Missing rule block for ${m}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, expectedMatches.length);
});

test('firestore.rules enforces capability-scoped invariants (no profile list, Master Gate, request.time, hasOnly)', () => {
  assert.ok(rulesSource.includes('allow list: if false;'), 'Profiles collection must forbid list');
  assert.ok(
    rulesSource.includes('allow list: if isValidProfileId(profileId) && resource.data.profileId == profileId;'),
    'Subcollection list must enforce profileId match'
  );
  assert.ok(rulesSource.includes('profileExists(profileId)'), 'Subcollections must check Master Gate');
  assert.ok(rulesSource.includes('incoming().createdAt == request.time'), 'Must enforce server timestamp on create');
  assert.ok(rulesSource.includes('incoming().updatedAt == request.time'), 'Must enforce server timestamp on update');
  assert.ok(rulesSource.includes('affectedKeys().hasOnly('), 'Updates must restrict affectedKeys');
  assert.ok(rulesSource.includes("id.matches('^kinetix_[a-zA-Z0-9_\\\\-]+$')"), 'Must harden profileId format');
});

test('generateProfileId produces valid high-entropy profileId tokens', () => {
  const id = generateProfileId();
  assert.ok(isValidProfileIdFormat(id), `Generated profileId should be valid: ${id}`);
  assert.equal(isValidProfileIdFormat('short'), false);
  assert.equal(isValidProfileIdFormat('bad_prefix_12345678901234567890'), false);
});

test('client sanitizers synchronize maxLength and bounds with firebase-blueprint.json', () => {
  assert.equal(BLUEPRINT_LIMITS.NAME_MAX, blueprint.entities.UserProfile.properties.name.maxLength);
  assert.equal(BLUEPRINT_LIMITS.MEAL_NAME_MAX, blueprint.entities.LoggedMeal.properties.name.maxLength);
  assert.equal(BLUEPRINT_LIMITS.NOTE_MAX, blueprint.entities.WeightEntry.properties.note.maxLength);
  assert.equal(BLUEPRINT_LIMITS.WORKOUT_TITLE_MAX, blueprint.entities.CompletedWorkout.properties.title.maxLength);

  const pid = generateProfileId();

  const meal = sanitizeMealPayload(
    pid,
    {
      date: '2026-11-30',
      category: 'lunch',
      name: 'X'.repeat(300),
      servingLabel: 'Y'.repeat(200),
      servings: 999,
      calories: -50,
      proteinG: 2000,
      carbsG: 40,
      fatG: 10,
    },
    '12:30'
  );
  assert.equal(meal.name.length, 120);
  assert.equal(meal.servingLabel.length, 60);
  assert.equal(meal.servings, 50);
  assert.equal(meal.calories, 0);
  assert.equal(meal.proteinG, 1000);

  const wt = sanitizeWeightPayload(pid, {
    date: '2026-11-30',
    weightKg: 78.4,
    note: '   ',
  });
  assert.equal('note' in wt, false, 'Empty optional note should be omitted');
  assert.equal('bodyFatPct' in wt, false);

  const cw = sanitizeCompletedWorkoutPayload(
    pid,
    {
      date: '2026-11-30',
      routineId: 'adv-metabolic-complex',
      title: 'A'.repeat(250),
      category: 'strength',
      difficulty: 'advanced',
      durationMin: 48,
      caloriesBurned: 540,
      includedWarmup: true,
      totalVolumeKg: 4200,
    },
    '18:10'
  );
  assert.equal(cw.title.length, 140);
  assert.equal(cw.totalVolumeKg, 4200);

  const prof = sanitizeUserProfileFields({
    name: '   ',
    age: 5,
    sex: 'male',
    heightCm: 300,
    startWeightKg: 10,
    goalWeightKg: 75,
    activityLevel: 'moderate',
    weeklyLossGoalKg: 0.5,
    unit: 'kg',
    calorieTarget: 500,
    proteinTargetG: 160,
    carbsTargetG: 180,
    fatTargetG: 60,
    waterTargetMl: 2500,
  });
  assert.equal(prof.name, 'Athlete');
  assert.equal(prof.age, 13);
  assert.equal(prof.heightCm, 250);
  assert.equal(prof.startWeightKg, 25);
  assert.equal(prof.calorieTarget, 800);

  const safeId = makeSafeDocId('gr', 'Chicken Breast (1.5 kg) & Oats!');
  assert.match(safeId, BLUEPRINT_LIMITS.ID_PATTERN);
});
