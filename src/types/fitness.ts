export type NavTab = 'today' | 'food' | 'workouts' | 'weight';

export type WeightUnit = 'kg' | 'lbs';
export type MealCategory = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type SexType = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutCategory = 'warmup' | 'hiit' | 'strength' | 'core' | 'cardio';
export type DietStyle = 'high-protein' | 'indian' | 'mediterranean' | 'low-carb' | 'plant-based';

export type FoodCuisine = 'indian' | 'global';

export type FoodFilterKey =
  | 'all'
  | 'indian'
  | 'south-indian'
  | 'north-indian'
  | 'sprouts-veg'
  | 'non-veg-egg'
  | 'rice-roti'
  | 'snacks-drinks'
  | 'global';

export interface UserProfile {
  name: string;
  sex: SexType;
  age: number;
  heightCm: number;
  startWeightKg: number;
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  weeklyLossGoalKg: number;
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  unit: WeightUnit;
}

export interface WeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  bodyFatPct?: number;
  waistCm?: number;
  note?: string;
}

export interface FoodCatalogItem {
  id: string;
  name: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  category: MealCategory;
  cuisine?: FoodCuisine;
  tags?: string[];
}

export interface LoggedMeal {
  id: string;
  date: string; // YYYY-MM-DD
  category: MealCategory;
  name: string;
  servingLabel: string;
  servings: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedAt: string; // HH:mm
}

export interface WaterLog {
  id: string;
  date: string; // YYYY-MM-DD
  amountMl: number;
  loggedAt: string;
}

export interface DietMeal {
  id: string;
  category: MealCategory;
  name: string;
  prepMinutes: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: string[];
  notes: string;
}

export interface DietPlan {
  id: string;
  name: string;
  style: DietStyle;
  tagline: string;
  description: string;
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  bestFor: string;
  imageUrl?: string;
  meals: DietMeal[];
  groceryList: string[];
}

export type EquipmentGroup = 'barbell' | 'dumbbells' | 'machines_cables' | 'cardio_conditioning';

export interface ExerciseItem {
  id: string;
  name: string;
  equipment: string;
  sets: number;
  repsOrDuration: string;
  defaultReps?: number;
  defaultLoadKg?: number;
  durationSec: number; // estimated work duration per set for timer
  restSec: number;
  targetMuscles: string;
  cue: string;
}

export interface WorkoutRoutine {
  id: string;
  title: string;
  category: WorkoutCategory;
  difficulty: DifficultyLevel;
  durationMin: number;
  caloriesBurned: number;
  equipment: string;
  equipmentGroups: EquipmentGroup[];
  focus: string;
  description: string;
  recommendedWarmupId?: string;
  imageUrl?: string;
  exercises: ExerciseItem[];
}

export interface WorkoutPlanDay {
  dayNumber: number;
  label: string;
  warmupId: string | null;
  workoutId: string | null; // null = Active Recovery
  recoveryNote?: string;
}

export interface WeightLossWorkoutPlan {
  id: string;
  name: string;
  level: DifficultyLevel;
  weeks: number;
  daysPerWeek: number;
  estimatedWeeklyBurn: number;
  summary: string;
  schedule: WorkoutPlanDay[];
}

export interface CompletedWorkout {
  id: string;
  date: string; // YYYY-MM-DD
  routineId: string;
  title: string;
  category: WorkoutCategory;
  difficulty: DifficultyLevel;
  durationMin: number;
  caloriesBurned: number;
  totalVolumeKg?: number;
  includedWarmup: boolean;
  completedAt: string;
}

export interface FitnessState {
  profile: UserProfile;
  weights: WeightEntry[];
  meals: LoggedMeal[];
  waterLogs: WaterLog[];
  activeDietPlanId: string;
  checkedGroceryItems: Record<string, boolean>;
  activeWorkoutPlanId: string;
  completedPlanDays: Record<string, boolean>; // key: `${planId}-d${dayNumber}`
  completedWorkouts: CompletedWorkout[];
}
