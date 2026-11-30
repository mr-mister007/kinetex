import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DIET_PLANS } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  CompletedWorkout,
  DietMeal,
  FitnessState,
  LoggedMeal,
  UserProfile,
  WaterLog,
  WeightEntry,
} from '../types/fitness';
import {
  createDefaultNewUserProfile,
  generateProfileId,
  isValidProfileIdFormat,
  makeSafeDocId,
  sanitizeCompletedWorkoutPayload,
  sanitizeMealPayload,
  sanitizeUserProfileFields,
  sanitizeWeightPayload,
} from '../utils/firestoreSanitizers';

const PROFILE_STORAGE_KEY = 'kinetix_firestore_profile_id_v1';
const DEFAULT_DIET_PLAN_ID = 'high-protein-cut';
const DEFAULT_WORKOUT_PLAN_ID = 'plan-metabolic-shred';

function getOrCreateProfileId(): string {
  if (typeof window === 'undefined') return generateProfileId();
  try {
    const saved = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved && isValidProfileIdFormat(saved)) {
      return saved;
    }
    const created = generateProfileId();
    window.localStorage.setItem(PROFILE_STORAGE_KEY, created);
    return created;
  } catch {
    return generateProfileId();
  }
}

function createEmptyState(): FitnessState {
  return {
    profile: createDefaultNewUserProfile(),
    weights: [],
    meals: [],
    waterLogs: [],
    activeDietPlanId: DEFAULT_DIET_PLAN_ID,
    checkedGroceryItems: {},
    activeWorkoutPlanId: DEFAULT_WORKOUT_PLAN_ID,
    completedPlanDays: {},
    completedWorkouts: [],
  };
}

function nowTimeString(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function makeUniqueDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useFitnessStore() {
  const [profileId, setProfileId] = useState<string>(() => getOrCreateProfileId());
  const [state, setState] = useState<FitnessState>(() => createEmptyState());
  const [loading, setLoading] = useState(true);
  const [profileCompleted, setProfileCompleted] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const switchProfileId = useCallback((nextId: string): boolean => {
    const trimmed = nextId.trim();
    if (!isValidProfileIdFormat(trimmed)) return false;
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage errors cleanly
    }
    setProfileId(trimmed);
    return true;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const unsubscribers: (() => void)[] = [];
    const profileDocRef = doc(db, 'profiles', profileId);

    setLoading(true);
    setState(createEmptyState());

    async function bootstrapAndSubscribe() {
      try {
        // Ensure parent /profiles/{profileId} document exists first (Master Gate invariant)
        const existingSnap = await getDoc(profileDocRef);
        if (!existingSnap.exists()) {
          const defaultProfile = sanitizeUserProfileFields(createDefaultNewUserProfile());
          await setDoc(profileDocRef, {
            profileId,
            ...defaultProfile,
            activeDietPlanId: DEFAULT_DIET_PLAN_ID,
            activeWorkoutPlanId: DEFAULT_WORKOUT_PLAN_ID,
            profileCompleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        if (!cancelled) {
          try {
            handleFirestoreError(error, OperationType.WRITE, `profiles/${profileId}`, profileId);
          } catch (wrapped) {
            setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
        return;
      }

      if (cancelled) return;

      // 1. Profile & active plan listener
      unsubscribers.push(
        onSnapshot(
          profileDocRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              setProfileCompleted(Boolean(data.profileCompleted));
              setState((prev) => ({
                ...prev,
                profile: {
                  name: typeof data.name === 'string' ? data.name : prev.profile.name,
                  sex: data.sex ?? prev.profile.sex,
                  age: typeof data.age === 'number' ? data.age : prev.profile.age,
                  heightCm: typeof data.heightCm === 'number' ? data.heightCm : prev.profile.heightCm,
                  startWeightKg:
                    typeof data.startWeightKg === 'number'
                      ? data.startWeightKg
                      : prev.profile.startWeightKg,
                  goalWeightKg:
                    typeof data.goalWeightKg === 'number'
                      ? data.goalWeightKg
                      : prev.profile.goalWeightKg,
                  activityLevel: data.activityLevel ?? prev.profile.activityLevel,
                  weeklyLossGoalKg:
                    typeof data.weeklyLossGoalKg === 'number'
                      ? data.weeklyLossGoalKg
                      : prev.profile.weeklyLossGoalKg,
                  calorieTarget:
                    typeof data.calorieTarget === 'number'
                      ? data.calorieTarget
                      : prev.profile.calorieTarget,
                  proteinTargetG:
                    typeof data.proteinTargetG === 'number'
                      ? data.proteinTargetG
                      : prev.profile.proteinTargetG,
                  carbsTargetG:
                    typeof data.carbsTargetG === 'number'
                      ? data.carbsTargetG
                      : prev.profile.carbsTargetG,
                  fatTargetG:
                    typeof data.fatTargetG === 'number' ? data.fatTargetG : prev.profile.fatTargetG,
                  waterTargetMl:
                    typeof data.waterTargetMl === 'number'
                      ? data.waterTargetMl
                      : prev.profile.waterTargetMl,
                  unit: data.unit === 'lbs' ? 'lbs' : 'kg',
                },
                activeDietPlanId:
                  typeof data.activeDietPlanId === 'string'
                    ? data.activeDietPlanId
                    : prev.activeDietPlanId,
                activeWorkoutPlanId:
                  typeof data.activeWorkoutPlanId === 'string'
                    ? data.activeWorkoutPlanId
                    : prev.activeWorkoutPlanId,
              }));
            }
            setLoading(false);
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, `profiles/${profileId}`, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 2. Meals listener
      const mealsPath = `profiles/${profileId}/meals`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, mealsPath), where('profileId', '==', profileId)),
          (snap) => {
            const items: (LoggedMeal & { _ts: number })[] = snap.docs.map((d) => {
              const data = d.data();
              const ts =
                data.createdAt && typeof data.createdAt.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : 0;
              return {
                id: d.id,
                date: String(data.date ?? ''),
                category: data.category,
                name: String(data.name ?? ''),
                servingLabel: String(data.servingLabel ?? ''),
                servings: Number(data.servings ?? 1),
                calories: Number(data.calories ?? 0),
                proteinG: Number(data.proteinG ?? 0),
                carbsG: Number(data.carbsG ?? 0),
                fatG: Number(data.fatG ?? 0),
                loggedAt: String(data.loggedAt ?? ''),
                _ts: ts,
              };
            });
            items.sort((a, b) => b._ts - a._ts);
            setState((prev) => ({
              ...prev,
              meals: items.map(({ _ts: _ignored, ...m }) => m),
            }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, mealsPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 3. Water logs listener
      const waterPath = `profiles/${profileId}/waterLogs`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, waterPath), where('profileId', '==', profileId)),
          (snap) => {
            const items: WaterLog[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                date: String(data.date ?? ''),
                amountMl: Number(data.amountMl ?? 0),
                loggedAt: String(data.loggedAt ?? ''),
              };
            });
            setState((prev) => ({ ...prev, waterLogs: items }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, waterPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 4. Weight entries listener
      const weightsPath = `profiles/${profileId}/weights`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, weightsPath), where('profileId', '==', profileId)),
          (snap) => {
            const items: WeightEntry[] = snap.docs.map((d) => {
              const data = d.data();
              const entry: WeightEntry = {
                id: d.id,
                date: String(data.date ?? d.id),
                weightKg: Number(data.weightKg ?? 0),
              };
              if (typeof data.bodyFatPct === 'number') entry.bodyFatPct = data.bodyFatPct;
              if (typeof data.waistCm === 'number') entry.waistCm = data.waistCm;
              if (typeof data.note === 'string') entry.note = data.note;
              return entry;
            });
            items.sort((a, b) => a.date.localeCompare(b.date));
            setState((prev) => ({ ...prev, weights: items }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, weightsPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 5. Completed gym workouts listener
      const workoutsPath = `profiles/${profileId}/workouts`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, workoutsPath), where('profileId', '==', profileId)),
          (snap) => {
            const items: (CompletedWorkout & { _ts: number })[] = snap.docs.map((d) => {
              const data = d.data();
              const ts =
                data.createdAt && typeof data.createdAt.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : 0;
              const cw: CompletedWorkout & { _ts: number } = {
                id: d.id,
                date: String(data.date ?? ''),
                routineId: String(data.routineId ?? ''),
                title: String(data.title ?? ''),
                category: data.category,
                difficulty: data.difficulty,
                durationMin: Number(data.durationMin ?? 0),
                caloriesBurned: Number(data.caloriesBurned ?? 0),
                includedWarmup: Boolean(data.includedWarmup),
                completedAt: String(data.completedAt ?? ''),
                _ts: ts,
              };
              if (typeof data.totalVolumeKg === 'number') cw.totalVolumeKg = data.totalVolumeKg;
              return cw;
            });
            items.sort((a, b) => b._ts - a._ts);
            setState((prev) => ({
              ...prev,
              completedWorkouts: items.map(({ _ts: _ignored, ...cw }) => cw),
            }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, workoutsPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 6. Workout plan day checks listener
      const planDaysPath = `profiles/${profileId}/planDays`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, planDaysPath), where('profileId', '==', profileId)),
          (snap) => {
            const map: Record<string, boolean> = {};
            snap.docs.forEach((d) => {
              const data = d.data();
              map[d.id] = Boolean(data.completed);
            });
            setState((prev) => ({ ...prev, completedPlanDays: map }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, planDaysPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );

      // 7. Grocery checkmarks listener
      const groceryPath = `profiles/${profileId}/groceryChecks`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, groceryPath), where('profileId', '==', profileId)),
          (snap) => {
            const map: Record<string, boolean> = {};
            snap.docs.forEach((d) => {
              const data = d.data();
              if (typeof data.itemName === 'string') {
                map[data.itemName] = Boolean(data.checked);
              }
            });
            setState((prev) => ({ ...prev, checkedGroceryItems: map }));
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.LIST, groceryPath, profileId);
            } catch (wrapped) {
              setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
            }
          }
        )
      );
    }

    void bootstrapAndSubscribe();

    return () => {
      cancelled = true;
      unsubscribers.forEach((u) => u());
    };
  }, [profileId]);

  const addMeal = useCallback(
    (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => {
      const docId = makeUniqueDocId('meal');
      const path = `profiles/${profileId}/meals/${docId}`;
      const payload = sanitizeMealPayload(profileId, meal, nowTimeString());

      void setDoc(doc(db, 'profiles', profileId, 'meals', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.CREATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const addDietMealToDate = useCallback(
    (dietMeal: DietMeal, date: string) => {
      addMeal({
        date,
        category: dietMeal.category,
        name: dietMeal.name,
        servingLabel: '1 plan meal',
        servings: 1,
        calories: dietMeal.calories,
        proteinG: dietMeal.proteinG,
        carbsG: dietMeal.carbsG,
        fatG: dietMeal.fatG,
      });
    },
    [addMeal]
  );

  const deleteMeal = useCallback(
    (id: string) => {
      const path = `profiles/${profileId}/meals/${id}`;
      void deleteDoc(doc(db, 'profiles', profileId, 'meals', id)).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.DELETE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const addWater = useCallback(
    (date: string, amountMl: number) => {
      if (amountMl === 0) return;
      let delta = Math.round(amountMl);
      if (delta < 0) {
        const currentTotal = state.waterLogs
          .filter((w) => w.date === date)
          .reduce((acc, w) => acc + w.amountMl, 0);
        delta = Math.max(-currentTotal, delta);
        if (delta === 0) return;
      }
      delta = Math.max(-5000, Math.min(5000, delta));

      const docId = makeUniqueDocId('wl');
      const path = `profiles/${profileId}/waterLogs/${docId}`;

      void setDoc(doc(db, 'profiles', profileId, 'waterLogs', docId), {
        profileId,
        date,
        amountMl: delta,
        loggedAt: nowTimeString(),
        createdAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.CREATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId, state.waterLogs]
  );

  const logWeight = useCallback(
    (entry: Omit<WeightEntry, 'id'>) => {
      const sanitized = sanitizeWeightPayload(profileId, entry);
      const docId = sanitized.date;
      const docRef = doc(db, 'profiles', profileId, 'weights', docId);
      const path = `profiles/${profileId}/weights/${docId}`;
      const existingEntry = state.weights.find((w) => w.id === docId || w.date === docId);

      const op = existingEntry
        ? updateDoc(docRef, {
            weightKg: sanitized.weightKg,
            bodyFatPct: sanitized.bodyFatPct !== undefined ? sanitized.bodyFatPct : deleteField(),
            waistCm: sanitized.waistCm !== undefined ? sanitized.waistCm : deleteField(),
            note: sanitized.note !== undefined ? sanitized.note : deleteField(),
            updatedAt: serverTimestamp(),
          })
        : setDoc(docRef, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

      void op.catch((error) => {
        try {
          handleFirestoreError(
            error,
            existingEntry ? OperationType.UPDATE : OperationType.CREATE,
            path,
            profileId
          );
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId, state.weights]
  );

  const deleteWeight = useCallback(
    (id: string) => {
      const path = `profiles/${profileId}/weights/${id}`;
      void deleteDoc(doc(db, 'profiles', profileId, 'weights', id)).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.DELETE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const activateDietPlan = useCallback(
    (planId: string, syncTargets = true) => {
      const plan = DIET_PLANS.find((p) => p.id === planId);
      if (!plan) return;
      const path = `profiles/${profileId}`;
      const patch = syncTargets
        ? {
            activeDietPlanId: planId,
            calorieTarget: plan.dailyCalories,
            proteinTargetG: plan.proteinG,
            carbsTargetG: plan.carbsG,
            fatTargetG: plan.fatG,
            updatedAt: serverTimestamp(),
          }
        : {
            activeDietPlanId: planId,
            updatedAt: serverTimestamp(),
          };

      void updateDoc(doc(db, 'profiles', profileId), patch).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const toggleGroceryItem = useCallback(
    (item: string) => {
      const docId = makeSafeDocId('gr', item);
      const nextChecked = !state.checkedGroceryItems[item];
      const path = `profiles/${profileId}/groceryChecks/${docId}`;

      void setDoc(doc(db, 'profiles', profileId, 'groceryChecks', docId), {
        profileId,
        itemName: item.trim().slice(0, 120),
        checked: nextChecked,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.WRITE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId, state.checkedGroceryItems]
  );

  const setActiveWorkoutPlan = useCallback(
    (planId: string) => {
      const path = `profiles/${profileId}`;
      void updateDoc(doc(db, 'profiles', profileId), {
        activeWorkoutPlanId: planId,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const togglePlanDay = useCallback(
    (planId: string, dayNumber: number) => {
      const key = `${planId}-d${dayNumber}`;
      const nextCompleted = !state.completedPlanDays[key];
      const path = `profiles/${profileId}/planDays/${key}`;

      void setDoc(doc(db, 'profiles', profileId, 'planDays', key), {
        profileId,
        planId,
        dayNumber,
        completed: nextCompleted,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.WRITE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId, state.completedPlanDays]
  );

  const logCompletedWorkout = useCallback(
    (workout: Omit<CompletedWorkout, 'id' | 'completedAt'>) => {
      const docId = makeUniqueDocId('cw');
      const path = `profiles/${profileId}/workouts/${docId}`;
      const payload = sanitizeCompletedWorkoutPayload(profileId, workout, nowTimeString());

      void setDoc(doc(db, 'profiles', profileId, 'workouts', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      }).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.CREATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const deleteCompletedWorkout = useCallback(
    (id: string) => {
      const path = `profiles/${profileId}/workouts/${id}`;
      void deleteDoc(doc(db, 'profiles', profileId, 'workouts', id)).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.DELETE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const merged = sanitizeUserProfileFields({ ...state.profile, ...patch });
      const path = `profiles/${profileId}`;
      const isFullSave = Object.keys(patch).length > 1;

      const updatePayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      (Object.keys(patch) as (keyof UserProfile)[]).forEach((k) => {
        updatePayload[k] = merged[k];
      });
      if (isFullSave) {
        updatePayload.profileCompleted = true;
      }

      void updateDoc(doc(db, 'profiles', profileId), updatePayload).catch((error) => {
        try {
          handleFirestoreError(error, OperationType.UPDATE, path, profileId);
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      });
    },
    [profileId, state.profile]
  );

  return {
    profileId,
    switchProfileId,
    state,
    loading,
    profileCompleted,
    addMeal,
    addDietMealToDate,
    deleteMeal,
    addWater,
    logWeight,
    deleteWeight,
    activateDietPlan,
    toggleGroceryItem,
    setActiveWorkoutPlan,
    togglePlanDay,
    logCompletedWorkout,
    deleteCompletedWorkout,
    updateProfile,
  };
}
