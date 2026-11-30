import type {
  ActivityLevel,
  CompletedWorkout,
  DifficultyLevel,
  LoggedMeal,
  MealCategory,
  SexType,
  UserProfile,
  WeightEntry,
  WeightUnit,
  WorkoutCategory,
} from '../types/fitness';

/**
 * Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  NAME_MAX: 80,
  MEAL_NAME_MAX: 120,
  SERVING_LABEL_MAX: 60,
  WORKOUT_TITLE_MAX: 140,
  GROCERY_ITEM_MAX: 120,
  NOTE_MAX: 200,
  ID_MAX: 128,
  PROFILE_ID_MIN: 24,
  PLAN_ID_MAX: 64,
  TIME_MAX: 16,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  PROFILE_ID_PATTERN: /^kinetix_[a-zA-Z0-9_-]+$/,
} as const;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function cleanString(val: string, maxLen: number, fallback: string): string {
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function isValidProfileIdFormat(id: string): boolean {
  return (
    id.length >= BLUEPRINT_LIMITS.PROFILE_ID_MIN &&
    id.length <= BLUEPRINT_LIMITS.ID_MAX &&
    BLUEPRINT_LIMITS.PROFILE_ID_PATTERN.test(id)
  );
}

export function generateProfileId(): string {
  const bytes = new Uint8Array(12);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `kinetix_${hex}`;
}

export function makeSafeDocId(prefix: string, raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  const id = `${prefix}_${slug || 'item'}_${hash.toString(36)}`;
  return id.slice(0, BLUEPRINT_LIMITS.ID_MAX);
}

export function createDefaultNewUserProfile(displayName?: string | null): UserProfile {
  return {
    name: cleanString(displayName || 'Athlete', BLUEPRINT_LIMITS.NAME_MAX, 'Athlete'),
    age: 30,
    sex: 'male',
    heightCm: 175,
    startWeightKg: 80,
    goalWeightKg: 74,
    activityLevel: 'moderate',
    weeklyLossGoalKg: 0.5,
    unit: 'kg',
    calorieTarget: 1900,
    proteinTargetG: 160,
    carbsTargetG: 180,
    fatTargetG: 60,
    waterTargetMl: 2500,
  };
}

export function sanitizeUserProfileFields(profile: UserProfile): UserProfile {
  const validSex: SexType = (['male', 'female', 'other'] as const).includes(profile.sex)
    ? profile.sex
    : 'male';
  const validUnit: WeightUnit = profile.unit === 'lbs' ? 'lbs' : 'kg';
  const validActivity: ActivityLevel = (
    ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const
  ).includes(profile.activityLevel)
    ? profile.activityLevel
    : 'moderate';

  return {
    name: cleanString(profile.name, BLUEPRINT_LIMITS.NAME_MAX, 'Athlete'),
    age: Math.round(clamp(profile.age, 13, 120)),
    sex: validSex,
    heightCm: Math.round(clamp(profile.heightCm, 100, 250)),
    startWeightKg: Math.round(clamp(profile.startWeightKg, 25, 350) * 10) / 10,
    goalWeightKg: Math.round(clamp(profile.goalWeightKg, 25, 350) * 10) / 10,
    activityLevel: validActivity,
    weeklyLossGoalKg: Math.round(clamp(profile.weeklyLossGoalKg, 0, 2) * 100) / 100,
    unit: validUnit,
    calorieTarget: Math.round(clamp(profile.calorieTarget, 800, 10000)),
    proteinTargetG: Math.round(clamp(profile.proteinTargetG, 0, 600)),
    carbsTargetG: Math.round(clamp(profile.carbsTargetG, 0, 1000)),
    fatTargetG: Math.round(clamp(profile.fatTargetG, 0, 400)),
    waterTargetMl: Math.round(clamp(profile.waterTargetMl, 500, 10000)),
  };
}

export function sanitizeMealPayload(
  profileId: string,
  meal: Omit<LoggedMeal, 'id' | 'loggedAt'>,
  loggedAt: string
) {
  const validCategory: MealCategory = (
    ['breakfast', 'lunch', 'dinner', 'snack'] as const
  ).includes(meal.category)
    ? meal.category
    : 'snack';

  return {
    profileId,
    date: BLUEPRINT_LIMITS.DATE_PATTERN.test(meal.date) ? meal.date : '2026-01-01',
    category: validCategory,
    name: cleanString(meal.name, BLUEPRINT_LIMITS.MEAL_NAME_MAX, 'Meal'),
    servingLabel: cleanString(meal.servingLabel, BLUEPRINT_LIMITS.SERVING_LABEL_MAX, '1 serving'),
    servings: Math.round(clamp(meal.servings, 0.1, 50) * 100) / 100,
    calories: Math.round(clamp(meal.calories, 0, 10000)),
    proteinG: Math.round(clamp(meal.proteinG, 0, 1000)),
    carbsG: Math.round(clamp(meal.carbsG, 0, 1000)),
    fatG: Math.round(clamp(meal.fatG, 0, 1000)),
    loggedAt: cleanString(loggedAt, BLUEPRINT_LIMITS.TIME_MAX, '12:00'),
  };
}

export function sanitizeWeightPayload(profileId: string, entry: Omit<WeightEntry, 'id'>) {
  const base: {
    profileId: string;
    date: string;
    weightKg: number;
    bodyFatPct?: number;
    waistCm?: number;
    note?: string;
  } = {
    profileId,
    date: BLUEPRINT_LIMITS.DATE_PATTERN.test(entry.date) ? entry.date : '2026-01-01',
    weightKg: Math.round(clamp(entry.weightKg, 25, 350) * 10) / 10,
  };

  if (entry.bodyFatPct !== undefined && Number.isFinite(entry.bodyFatPct)) {
    base.bodyFatPct = Math.round(clamp(entry.bodyFatPct, 2, 70) * 10) / 10;
  }
  if (entry.waistCm !== undefined && Number.isFinite(entry.waistCm)) {
    base.waistCm = Math.round(clamp(entry.waistCm, 30, 250) * 10) / 10;
  }
  if (entry.note !== undefined && entry.note.trim().length > 0) {
    base.note = entry.note.trim().slice(0, BLUEPRINT_LIMITS.NOTE_MAX);
  }
  return base;
}

export function sanitizeCompletedWorkoutPayload(
  profileId: string,
  workout: Omit<CompletedWorkout, 'id' | 'completedAt'>,
  completedAt: string
) {
  const validCategory: WorkoutCategory = (
    ['warmup', 'strength', 'hiit', 'core', 'cardio'] as const
  ).includes(workout.category)
    ? workout.category
    : 'strength';

  const validDifficulty: DifficultyLevel = (
    ['beginner', 'intermediate', 'advanced'] as const
  ).includes(workout.difficulty)
    ? workout.difficulty
    : 'intermediate';

  const base: {
    profileId: string;
    date: string;
    routineId: string;
    title: string;
    category: WorkoutCategory;
    difficulty: DifficultyLevel;
    durationMin: number;
    caloriesBurned: number;
    includedWarmup: boolean;
    totalVolumeKg?: number;
    completedAt: string;
  } = {
    profileId,
    date: BLUEPRINT_LIMITS.DATE_PATTERN.test(workout.date) ? workout.date : '2026-01-01',
    routineId: BLUEPRINT_LIMITS.ID_PATTERN.test(workout.routineId)
      ? workout.routineId.slice(0, BLUEPRINT_LIMITS.PLAN_ID_MAX)
      : 'gym-session',
    title: cleanString(workout.title, BLUEPRINT_LIMITS.WORKOUT_TITLE_MAX, 'Gym Workout'),
    category: validCategory,
    difficulty: validDifficulty,
    durationMin: Math.round(clamp(workout.durationMin, 1, 300)),
    caloriesBurned: Math.round(clamp(workout.caloriesBurned, 0, 5000)),
    includedWarmup: Boolean(workout.includedWarmup),
    completedAt: cleanString(completedAt, BLUEPRINT_LIMITS.TIME_MAX, '12:00'),
  };

  if (workout.totalVolumeKg !== undefined && Number.isFinite(workout.totalVolumeKg) && workout.totalVolumeKg > 0) {
    base.totalVolumeKg = Math.round(clamp(workout.totalVolumeKg, 0, 200000));
  }

  return base;
}
