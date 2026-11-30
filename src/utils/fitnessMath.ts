import type {
  ActivityLevel,
  CompletedWorkout,
  LoggedMeal,
  SexType,
  WaterLog,
  WeightEntry,
  WeightUnit,
} from '../types/fitness';

const KG_TO_LBS = 2.2046226218;

export function kgToLbs(kg: number): number {
  return Math.round(kg * KG_TO_LBS * 10) / 10;
}

export function lbsToKg(lbs: number): number {
  return Math.round((lbs / KG_TO_LBS) * 10) / 10;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  const val = unit === 'lbs' ? kgToLbs(kg) : Math.round(kg * 10) / 10;
  return `${val.toFixed(1)} ${unit}`;
}

export function formatWeightNumber(kg: number, unit: WeightUnit): number {
  return unit === 'lbs' ? kgToLbs(kg) : Math.round(kg * 10) / 10;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateString(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  return getLocalDateString(dt);
}

export function getLastNDays(endDateStr: string, count: number): { date: string; dayShort: string; dayNum: number }[] {
  const days: { date: string; dayShort: string; dayNum: number }[] = [];
  const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = count - 1; i >= 0; i--) {
    const dateStr = offsetDateString(endDateStr, -i);
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    days.push({
      date: dateStr,
      dayShort: weekdayLabels[dt.getDay()],
      dayNum: d,
    });
  }
  return days;
}

export function calculateBMR(weightKg: number, heightCm: number, age: number, sex: SexType): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (sex === 'male') return Math.round(base + 5);
  if (sex === 'female') return Math.round(base - 161);
  return Math.round(base - 78);
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateTDEE(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: SexType,
  activityLevel: ActivityLevel
): number {
  const bmr = calculateBMR(weightKg, heightCm, age, sex);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateRecommendedCalorieTarget(
  tdee: number,
  weeklyLossGoalKg: number,
  sex: SexType
): number {
  // ~7700 kcal per kg of body fat => daily deficit = (weeklyLossGoalKg * 7700) / 7
  const dailyDeficit = Math.round((weeklyLossGoalKg * 7700) / 7);
  const safeFloor = sex === 'male' ? 1500 : 1200;
  return Math.max(safeFloor, tdee - dailyDeficit);
}

export interface BMIResult {
  bmi: number;
  category: 'Underweight' | 'Healthy' | 'Overweight' | 'Obese';
}

export function calculateBMI(weightKg: number, heightCm: number): BMIResult {
  if (heightCm <= 0 || weightKg <= 0) {
    return { bmi: 0, category: 'Healthy' };
  }
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  if (bmi < 18.5) return { bmi, category: 'Underweight' };
  if (bmi < 25) return { bmi, category: 'Healthy' };
  if (bmi < 30) return { bmi, category: 'Overweight' };
  return { bmi, category: 'Obese' };
}

export interface DailyNutritionSummary {
  caloriesConsumed: number;
  caloriesBurned: number;
  netCalories: number;
  caloriesRemaining: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
  calorieProgressPct: number;
  status: 'under' | 'on_track' | 'over';
}

export function computeDailySummary(
  date: string,
  meals: LoggedMeal[],
  waterLogs: WaterLog[],
  completedWorkouts: CompletedWorkout[],
  calorieTarget: number
): DailyNutritionSummary {
  const dayMeals = meals.filter((m) => m.date === date);
  const dayWater = waterLogs.filter((w) => w.date === date);
  const dayWorkouts = completedWorkouts.filter((w) => w.date === date);

  const caloriesConsumed = Math.round(dayMeals.reduce((acc, m) => acc + m.calories, 0));
  const proteinG = Math.round(dayMeals.reduce((acc, m) => acc + m.proteinG, 0));
  const carbsG = Math.round(dayMeals.reduce((acc, m) => acc + m.carbsG, 0));
  const fatG = Math.round(dayMeals.reduce((acc, m) => acc + m.fatG, 0));
  const waterMl = Math.round(dayWater.reduce((acc, w) => acc + w.amountMl, 0));
  const caloriesBurned = Math.round(dayWorkouts.reduce((acc, w) => acc + w.caloriesBurned, 0));

  const netCalories = caloriesConsumed - caloriesBurned;
  const caloriesRemaining = calorieTarget - netCalories;
  const calorieProgressPct = calorieTarget > 0 ? Math.min(100, Math.round((caloriesConsumed / calorieTarget) * 100)) : 0;

  let status: 'under' | 'on_track' | 'over' = 'under';
  if (netCalories > calorieTarget) {
    status = 'over';
  } else if (calorieTarget > 0 && netCalories >= calorieTarget * 0.75) {
    status = 'on_track';
  }

  return {
    caloriesConsumed,
    caloriesBurned,
    netCalories,
    caloriesRemaining,
    proteinG,
    carbsG,
    fatG,
    waterMl,
    calorieProgressPct,
    status,
  };
}

export interface WeightAnalytics {
  currentKg: number;
  startKg: number;
  goalKg: number;
  totalChangeKg: number;
  remainingToGoalKg: number;
  progressPct: number;
  weeklyPaceKg: number; // negative means losing weight
  estimatedWeeksToGoal: number | null;
}

export function computeWeightAnalytics(
  entries: WeightEntry[],
  fallbackStartKg: number,
  goalKg: number
): WeightAnalytics {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) {
    return {
      currentKg: fallbackStartKg,
      startKg: fallbackStartKg,
      goalKg,
      totalChangeKg: 0,
      remainingToGoalKg: Math.round((fallbackStartKg - goalKg) * 10) / 10,
      progressPct: 0,
      weeklyPaceKg: 0,
      estimatedWeeksToGoal: null,
    };
  }

  const first = sorted[0];
  const latest = sorted[sorted.length - 1];
  const startKg = first.weightKg;
  const currentKg = latest.weightKg;
  const totalChangeKg = Math.round((currentKg - startKg) * 10) / 10;
  const remainingToGoalKg = Math.round((currentKg - goalKg) * 10) / 10;

  const totalToLose = startKg - goalKg;
  let progressPct = 0;
  if (totalToLose > 0) {
    const lost = startKg - currentKg;
    progressPct = Math.max(0, Math.min(100, Math.round((lost / totalToLose) * 100)));
  } else if (currentKg <= goalKg) {
    progressPct = 100;
  }

  let weeklyPaceKg = 0;
  if (sorted.length >= 2) {
    const d0 = new Date(`${first.date}T00:00:00`).getTime();
    const d1 = new Date(`${latest.date}T00:00:00`).getTime();
    const daysElapsed = Math.max(1, (d1 - d0) / (1000 * 60 * 60 * 24));
    weeklyPaceKg = Math.round(((currentKg - startKg) / daysElapsed) * 7 * 100) / 100;
  }

  let estimatedWeeksToGoal: number | null = null;
  if (remainingToGoalKg <= 0) {
    estimatedWeeksToGoal = 0;
  } else if (weeklyPaceKg < -0.05) {
    estimatedWeeksToGoal = Math.ceil(remainingToGoalKg / Math.abs(weeklyPaceKg));
  }

  return {
    currentKg,
    startKg,
    goalKg,
    totalChangeKg,
    remainingToGoalKg,
    progressPct,
    weeklyPaceKg,
    estimatedWeeksToGoal,
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateMealInput(input: {
  name: string;
  calories: string;
  proteinG: string;
  carbsG: string;
  fatG: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) {
    errors.name = 'Enter a food or meal name.';
  }
  const cal = Number(input.calories);
  if (!input.calories.trim() || Number.isNaN(cal) || cal <= 0 || cal > 5000) {
    errors.calories = 'Enter calories between 1 and 5000.';
  }
  const pro = Number(input.proteinG === '' ? '0' : input.proteinG);
  const carb = Number(input.carbsG === '' ? '0' : input.carbsG);
  const fat = Number(input.fatG === '' ? '0' : input.fatG);
  if (Number.isNaN(pro) || pro < 0 || pro > 500) {
    errors.proteinG = 'Protein must be 0–500 g.';
  }
  if (Number.isNaN(carb) || carb < 0 || carb > 800) {
    errors.carbsG = 'Carbs must be 0–800 g.';
  }
  if (Number.isNaN(fat) || fat < 0 || fat > 400) {
    errors.fatG = 'Fat must be 0–400 g.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateWeightInput(input: {
  date: string;
  weight: string;
  unit: WeightUnit;
  bodyFatPct?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Select a valid date.';
  }
  const w = Number(input.weight);
  const minW = input.unit === 'lbs' ? 60 : 25;
  const maxW = input.unit === 'lbs' ? 660 : 300;
  if (!input.weight.trim() || Number.isNaN(w) || w < minW || w > maxW) {
    errors.weight = `Enter a weight between ${minW} and ${maxW} ${input.unit}.`;
  }
  if (input.bodyFatPct && input.bodyFatPct.trim() !== '') {
    const bf = Number(input.bodyFatPct);
    if (Number.isNaN(bf) || bf < 3 || bf > 65) {
      errors.bodyFatPct = 'Body fat must be between 3% and 65%.';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export interface LoggedSetEntry {
  completed: boolean;
  loadKg: number;
  reps: number;
}

export function computeSessionVolumeKg(sets: Record<string, LoggedSetEntry>): number {
  let total = 0;
  for (const entry of Object.values(sets)) {
    if (entry.completed && entry.loadKg > 0 && entry.reps > 0) {
      total += entry.loadKg * entry.reps;
    }
  }
  return Math.round(total);
}

