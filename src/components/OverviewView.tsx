import React from 'react';
import {
  ArrowRight,
  Droplets,
  Flame,
  Moon,
  Play,
  Plus,
  Scale,
  SlidersHorizontal,
  Sun,
  Utensils,
} from 'lucide-react';
import { DIET_PLANS, IMAGES, WEIGHT_LOSS_WORKOUT_PLANS, WORKOUT_ROUTINES } from '../data/seedData';
import type { ThemeMode } from '../hooks/useTheme';
import type { FitnessState, NavTab, WorkoutRoutine } from '../types/fitness';
import {
  calculateBMI,
  computeDailySummary,
  computeWeightAnalytics,
  formatWeight,
  getLastNDays,
  getLocalDateString,
} from '../utils/fitnessMath';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';

interface OverviewViewProps {
  state: FitnessState;
  selectedDate: string;
  profileCompleted?: boolean;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onSelectDate: (date: string) => void;
  onNavigate: (tab: NavTab) => void;
  onAddWater: (date: string, amountMl: number) => void;
  onStartWorkout: (routine: WorkoutRoutine, includeWarmup?: boolean) => void;
  onOpenGoalsModal: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  selectedDate,
  profileCompleted = true,
  theme = 'dark',
  onToggleTheme,
  onSelectDate,
  onNavigate,
  onAddWater,
  onStartWorkout,
  onOpenGoalsModal,
}) => {
  const today = getLocalDateString();
  const days = getLastNDays(today, 7);
  const { profile } = state;

  const summary = computeDailySummary(
    selectedDate,
    state.meals,
    state.waterLogs,
    state.completedWorkouts,
    profile.calorieTarget
  );

  const weightStats = computeWeightAnalytics(
    state.weights,
    profile.startWeightKg,
    profile.goalWeightKg
  );
  const bmi = calculateBMI(weightStats.currentKg, profile.heightCm);

  const activeDietPlan =
    DIET_PLANS.find((p) => p.id === state.activeDietPlanId) ?? DIET_PLANS[0];
  const activeWorkoutPlan =
    WEIGHT_LOSS_WORKOUT_PLANS.find((p) => p.id === state.activeWorkoutPlanId) ??
    WEIGHT_LOSS_WORKOUT_PLANS[0];

  // Pick next uncompleted workout day from active plan
  const nextScheduledDay =
    activeWorkoutPlan.schedule.find(
      (day) => day.workoutId && !state.completedPlanDays[`${activeWorkoutPlan.id}-d${day.dayNumber}`]
    ) ?? activeWorkoutPlan.schedule[0];

  const featuredRoutine =
    WORKOUT_ROUTINES.find((r) => r.id === nextScheduledDay.workoutId) ??
    WORKOUT_ROUTINES.find((r) => r.id === 'adv-hiit-tabata')!;

  const recommendedWarmup = WORKOUT_ROUTINES.find(
    (r) => r.id === (nextScheduledDay.warmupId ?? featuredRoutine.recommendedWarmupId)
  );

  const dayMeals = state.meals.filter((m) => m.date === selectedDate);
  const waterPct = Math.min(100, Math.round((summary.waterMl / Math.max(1, profile.waterTargetMl)) * 100));

  // SVG ring geometry
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const ringOffset = circumference - (summary.calorieProgressPct / 100) * circumference;
  const ringStrokeClass =
    summary.status === 'over'
      ? 'stroke-rose-600 dark:stroke-rose-400'
      : 'stroke-volt-700 dark:stroke-volt-400';

  const statusLabel =
    summary.status === 'over'
      ? 'Over target'
      : summary.status === 'on_track'
        ? 'On target'
        : 'Deficit open';

  const workoutsThisWeek = state.completedWorkouts.filter((cw) =>
    days.some((d) => d.date === cw.date)
  ).length;

  const hasWeights = state.weights.length > 0;

  return (
    <div className="space-y-8">
      {/* First-Time Real Profile Setup Banner */}
      {!profileCompleted && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-volt-200 dark:border-volt-400/30 bg-volt-50/80 dark:bg-volt-400/10 px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-[#F3F5F7]">
              Personalize your weight &amp; calorie targets
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-300">
              Enter your current weight, height, age, and goal weight to calculate your real TDEE and daily macros.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGoalsModal}
            className="inline-flex items-center justify-center rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-4 py-2.5 text-xs font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            Set My Goals
          </button>
        </div>
      )}

      {/* Header & 7-Day Date Strip */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">
            {selectedDate === today ? 'Today' : selectedDate} · {activeDietPlan.name}
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7] text-balance">
            Daily weight-loss command
          </h1>
        </div>

        {/* Horizontal 7-Day Date Scroller */}
        <div
          role="group"
          aria-label="Select tracking date"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {days.map((d) => {
            const isSelected = d.date === selectedDate;
            const isToday = d.date === today;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                aria-pressed={isSelected}
                className={`flex flex-col items-center justify-center rounded-xl px-3 py-2 min-w-[52px] min-h-[54px] transition-colors shrink-0 ${
                  isSelected
                    ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950'
                    : 'bg-white dark:bg-carbon-850 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-carbon-700 hover:border-slate-300 dark:hover:border-carbon-600 hover:bg-slate-50 dark:hover:bg-carbon-800'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected
                      ? 'text-slate-300 dark:text-carbon-900'
                      : 'text-slate-500 dark:text-[#9BA1A6]'
                  }`}
                >
                  {isToday ? 'Today' : d.dayShort}
                </span>
                <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                  {d.dayNum}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Asymmetric 2-Column Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Calorie & Macro Balance Anchor (7 cols) */}
        <section
          aria-label="Daily calorie balance"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Calorie &amp; Deficit Balance</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-[#9BA1A6]">
                Target {profile.calorieTarget.toLocaleString()} kcal · {statusLabel}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5 text-volt-400" aria-hidden="true" />
                      Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                      Dark
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenGoalsModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Goals
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-7">
            {/* SVG Calorie Ring */}
            <div className="relative h-40 w-40 shrink-0 flex items-center justify-center">
              <svg className="h-40 w-40 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-slate-100 dark:stroke-carbon-800"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={ringOffset}
                  className={`${ringStrokeClass} transition-all duration-300`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                  {Math.abs(summary.caloriesRemaining).toLocaleString()}
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-[#9BA1A6]">
                  {summary.caloriesRemaining >= 0 ? 'kcal left' : 'kcal over'}
                </span>
              </div>
            </div>

            {/* Numeric Breakdown & Macro Bars */}
            <div className="w-full flex-1 space-y-5">
              <div className="grid grid-cols-3 gap-3 border-b border-slate-100 dark:border-carbon-700 pb-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Food Intake</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                    {summary.caloriesConsumed.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Workout Burn</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-volt-800 dark:text-volt-400 tabular-nums">
                    {summary.caloriesBurned > 0 ? `-${summary.caloriesBurned.toLocaleString()}` : '0'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Net Calories</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                    {summary.netCalories.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Protein', val: summary.proteinG, target: profile.proteinTargetG, bar: 'bg-volt-700 dark:bg-volt-400' },
                  { label: 'Carbs', val: summary.carbsG, target: profile.carbsTargetG, bar: 'bg-steel-700 dark:bg-steel-500' },
                  { label: 'Fat', val: summary.fatG, target: profile.fatTargetG, bar: 'bg-amber-600 dark:bg-gold-400' },
                ].map((macro) => {
                  const pct = Math.min(100, Math.round((macro.val / Math.max(1, macro.target)) * 100));
                  return (
                    <div key={macro.label}>
                      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-xs">
                        <span className="text-slate-600 dark:text-[#9BA1A6]">{macro.label}</span>
                        <span className="font-mono font-medium text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                          {macro.val}/{macro.target}g
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
                        <div className={`h-full rounded-full ${macro.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Hydration Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-carbon-700 pt-4">
            <div className="flex items-center gap-3">
              <Droplets className="h-4 w-4 text-steel-700 dark:text-steel-400 shrink-0" aria-hidden="true" />
              <div className="text-sm flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="font-medium text-[#12151A] dark:text-[#F3F5F7]">Water intake</span>
                <span className="text-slate-400 dark:text-carbon-600" aria-hidden="true">·</span>
                <span className="font-mono text-slate-700 dark:text-zinc-300 tabular-nums">
                  {summary.waterMl.toLocaleString()} / {profile.waterTargetMl.toLocaleString()} ml ({waterPct}%)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 250)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-800 px-3 py-2 text-xs font-medium text-slate-900 dark:text-[#F3F5F7] hover:bg-slate-200 dark:hover:bg-carbon-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                250 ml
              </button>
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 500)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-800 px-3 py-2 text-xs font-medium text-slate-900 dark:text-[#F3F5F7] hover:bg-slate-200 dark:hover:bg-carbon-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                500 ml
              </button>
            </div>
          </div>
        </section>

        {/* Featured Workout Session Card (5 cols) */}
        <section
          aria-label="Scheduled workout session"
          className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-carbon-700 bg-carbon-900 text-white min-h-[300px] flex flex-col justify-end"
        >
          <SafeImage
            src={featuredRoutine.imageUrl ?? IMAGES.workoutHiitAdvanced}
            alt={`${featuredRoutine.title} training studio`}
            fallbackLabel={featuredRoutine.title}
            fallbackType="workout"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D0F12]/95 via-[#111317]/75 to-[#111317]/30"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 sm:p-7 space-y-3.5">
            <div className="text-xs font-medium text-zinc-200">
              <span>Day {nextScheduledDay.dayNumber}</span>
              <span className="mx-1.5 text-zinc-400" aria-hidden="true">·</span>
              <span className="capitalize">{featuredRoutine.difficulty}</span>
              <span className="mx-1.5 text-zinc-400" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{featuredRoutine.durationMin} min</span>
              <span className="mx-1.5 text-zinc-400" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{featuredRoutine.caloriesBurned} kcal</span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white text-balance">
                {featuredRoutine.title}
              </h2>
              <p className="mt-1 text-xs text-zinc-300 truncate">
                Equipment: {featuredRoutine.equipment}
              </p>
              {recommendedWarmup && (
                <p className="mt-0.5 text-xs sm:text-sm text-zinc-200">
                  Paired with {recommendedWarmup.title} ({recommendedWarmup.durationMin} min)
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onStartWorkout(featuredRoutine, true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-volt-400 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-carbon-950 hover:bg-volt-300 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start with Warmup
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                All Workouts
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Full-Width 4-Column KPI Strip */}
      <section aria-label="Key progress metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('weight')}
          className="text-left rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 hover:border-slate-300 dark:hover:border-carbon-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
            <span>Current Weight</span>
            <Scale className="h-4 w-4 text-slate-400 dark:text-[#9BA1A6]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {hasWeights ? formatWeight(weightStats.currentKg, profile.unit) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {hasWeights
              ? `Goal ${formatWeight(profile.goalWeightKg, profile.unit)} · BMI ${bmi.bmi} (${bmi.category})`
              : `Tap to log first weigh-in · Goal ${formatWeight(profile.goalWeightKg, profile.unit)}`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('weight')}
          className="text-left rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 hover:border-slate-300 dark:hover:border-carbon-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
            <span>Total Lost</span>
            {hasWeights && (
              <span className="font-mono font-medium text-volt-800 dark:text-volt-400 tabular-nums">
                {weightStats.progressPct}%
              </span>
            )}
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {hasWeights
              ? `${weightStats.totalChangeKg > 0 ? '+' : ''}${formatWeight(weightStats.totalChangeKg, profile.unit)}`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {hasWeights
              ? `Pace ${weightStats.weeklyPaceKg.toFixed(2)} kg/wk`
              : 'Log 2+ weigh-ins for pace'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('intake')}
          className="text-left rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 hover:border-slate-300 dark:hover:border-carbon-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
            <span>Meals Logged</span>
            <Utensils className="h-4 w-4 text-slate-400 dark:text-[#9BA1A6]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {dayMeals.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {summary.proteinG}g protein · {summary.carbsG}g carbs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('workouts')}
          className="text-left rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 hover:border-slate-300 dark:hover:border-carbon-600 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
            <span>7-Day Sessions</span>
            <Flame className="h-4 w-4 text-volt-700 dark:text-volt-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
            {workoutsThisWeek} / {activeWorkoutPlan.daysPerWeek}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6] truncate">
            {activeWorkoutPlan.name}
          </p>
        </button>
      </section>

      {/* Secondary 2-Column Content Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Logged Meals Preview */}
        <section
          aria-label="Logged meals summary"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-carbon-700">
            <div>
              <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Intake for {selectedDate === today ? 'Today' : selectedDate}</h2>
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                {dayMeals.length} items · {summary.caloriesConsumed.toLocaleString()} kcal total
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('intake')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-volt-800 hover:text-volt-700 dark:text-volt-400 dark:hover:text-volt-300 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Log &amp; Manage
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {dayMeals.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600 dark:text-zinc-300">No meals logged for this date yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('intake')}
                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors min-h-[44px]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Log First Meal
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
              {dayMeals.slice(0, 5).map((meal) => (
                <li key={meal.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{meal.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
                      <span className="capitalize">{meal.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{meal.loggedAt}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        P {meal.proteinG}g / C {meal.carbsG}g / F {meal.fatG}g
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums shrink-0">
                    {meal.calories} kcal
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Active Diet Plan & Offline PWA Card */}
        <section
          aria-label="Active diet plan and app install"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 flex flex-col justify-between gap-6"
        >
          <div>
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Active Diet Plan</h2>
              <button
                type="button"
                onClick={() => onNavigate('diet')}
                className="text-sm font-medium text-volt-800 hover:text-volt-700 dark:text-volt-400 dark:hover:text-volt-300 whitespace-nowrap shrink-0"
              >
                View Plan
              </button>
            </div>
            <p className="mt-2 text-base font-medium text-[#12151A] dark:text-[#F3F5F7]">{activeDietPlan.name}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">{activeDietPlan.tagline}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
              <span>{activeDietPlan.dailyCalories} kcal/day</span>
              <span aria-hidden="true">·</span>
              <span>P {activeDietPlan.proteinG}g</span>
              <span aria-hidden="true">·</span>
              <span>C {activeDietPlan.carbsG}g</span>
              <span aria-hidden="true">·</span>
              <span>F {activeDietPlan.fatG}g</span>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-carbon-700 pt-5">
            <h3 className="text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7]">Offline-Ready App</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Install Kinetix to your home screen for full-screen workout timers and offline meal &amp; weight logging.
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="card" />
              <button
                type="button"
                onClick={onOpenGoalsModal}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                Recalculate TDEE
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
