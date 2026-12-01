import React, { useState } from 'react';
import {
  ArrowRight,
  Droplets,
  Moon,
  Play,
  Plus,
  Scale,
  SlidersHorizontal,
  Sun,
  Video,
  X,
} from 'lucide-react';
import {
  DIET_PLANS,
  IMAGES,
  WEIGHT_LOSS_WORKOUT_PLANS,
  WORKOUT_ROUTINES,
} from '../data/seedData';
import type { ThemeMode } from '../hooks/useTheme';
import type { FitnessState, NavTab, WeightEntry, WorkoutRoutine } from '../types/fitness';
import {
  computeDailySummary,
  computeWeightAnalytics,
  formatWeightNumber,
  getLocalDateString,
  lbsToKg,
  validateWeightInput,
} from '../utils/fitnessMath';
import { getRoutineVideo } from '../utils/youtube';
import { SafeImage } from './SafeImage';
import { YouTubeEmbed } from './YouTubeEmbed';

interface OverviewViewProps {
  state: FitnessState;
  selectedDate: string;
  profileCompleted: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectDate: (date: string) => void;
  onNavigate: (tab: NavTab) => void;
  onAddWater: (date: string, amountMl: number) => void;
  onLogWeight: (entry: Omit<WeightEntry, 'id'>) => void;
  onStartWorkout: (routine: WorkoutRoutine, includeWarmup?: boolean) => void;
  onOpenGoalsModal: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  state,
  selectedDate,
  profileCompleted,
  theme,
  onToggleTheme,
  onSelectDate,
  onNavigate,
  onAddWater,
  onLogWeight,
  onStartWorkout,
  onOpenGoalsModal,
}) => {
  const { profile } = state;
  const unit = profile.unit;
  const todayStr = getLocalDateString();

  const [quickWeightInput, setQuickWeightInput] = useState('');
  const [quickWeightError, setQuickWeightError] = useState<string | null>(null);
  const [quickWeightSaved, setQuickWeightSaved] = useState(false);
  const [showHeroVideo, setShowHeroVideo] = useState(false);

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

  const activeDiet =
    DIET_PLANS.find((p) => p.id === state.activeDietPlanId) ?? DIET_PLANS[0];
  const activeWorkoutPlan =
    WEIGHT_LOSS_WORKOUT_PLANS.find((p) => p.id === state.activeWorkoutPlanId) ??
    WEIGHT_LOSS_WORKOUT_PLANS[0];

  const nextPlanDay =
    activeWorkoutPlan.schedule.find(
      (d) => d.workoutId && !state.completedPlanDays[`${activeWorkoutPlan.id}-d${d.dayNumber}`]
    ) ?? activeWorkoutPlan.schedule[0];

  const featuredRoutine =
    WORKOUT_ROUTINES.find((r) => r.id === nextPlanDay.workoutId) ??
    WORKOUT_ROUTINES.find((r) => r.id === 'adv-metabolic-complex') ??
    WORKOUT_ROUTINES[0];

  const featuredVideo = getRoutineVideo(featuredRoutine.id);

  const dayMeals = state.meals.filter((m) => m.date === selectedDate);

  // Compact 7-day selector
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = getLocalDateString(d);
    return {
      dateStr,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      isToday: dateStr === todayStr,
    };
  });

  // Calorie Ring math
  const ringRadius = 50;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference - (summary.calorieProgressPct / 100) * ringCircumference;

  const ringStrokeClass =
    summary.status === 'over'
      ? 'stroke-rose-600 dark:stroke-rose-400'
      : 'stroke-volt-700 dark:stroke-volt-400';

  const waterPct = Math.min(
    100,
    Math.round((summary.waterMl / Math.max(1, profile.waterTargetMl)) * 100)
  );

  const hasLoggedWeight = state.weights.length > 0;
  const displayCurrentWeight = hasLoggedWeight
    ? `${formatWeightNumber(weightStats.currentKg, unit)} ${unit}`
    : null;
  const displayGoalWeight = `${formatWeightNumber(profile.goalWeightKg, unit)} ${unit}`;

  const handleQuickWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWeightInput({
      date: selectedDate,
      weight: quickWeightInput,
      unit,
    });
    if (!validation.valid) {
      setQuickWeightError(validation.errors.weight ?? 'Enter a valid weight.');
      return;
    }
    setQuickWeightError(null);
    const num = Number(quickWeightInput);
    const weightKg = unit === 'lbs' ? lbsToKg(num) : num;
    onLogWeight({
      date: selectedDate,
      weightKg: Math.round(weightKg * 10) / 10,
    });
    setQuickWeightInput('');
    setQuickWeightSaved(true);
    window.setTimeout(() => setQuickWeightSaved(false), 2400);
  };

  return (
    <div className="space-y-6">
      {/* Friendly first-time setup prompt */}
      {!profileCompleted && (
        <section
          aria-label="Personalize your goals"
          className="rounded-2xl border border-volt-200 dark:border-volt-400/30 bg-volt-50/70 dark:bg-volt-400/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7]">
              Set your current weight &amp; daily calorie goal
            </p>
            <p className="text-xs text-slate-600 dark:text-[#9BA1A6] mt-0.5">
              Takes 15 seconds — calculates your personalized daily target automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenGoalsModal}
            className="rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-4 py-2.5 text-xs font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            Set My Goals
          </button>
        </section>
      )}

      {/* Calm Header + 7-Day Date Strip */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
              {selectedDate === todayStr ? 'Today' : selectedDate}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
              {activeDiet.name}
            </p>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 text-slate-700 dark:text-zinc-200"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-volt-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenGoalsModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] min-h-[40px]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Goals
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Select date"
            className="flex items-center gap-1.5 overflow-x-auto"
          >
            {last7Days.map((d) => {
              const active = d.dateStr === selectedDate;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  onClick={() => onSelectDate(d.dateStr)}
                  aria-pressed={active}
                  className={`flex flex-col items-center justify-center rounded-xl px-2.5 py-1.5 min-w-[46px] min-h-[48px] transition-colors shrink-0 ${
                    active
                      ? 'bg-volt-800 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                      : 'bg-white dark:bg-carbon-850 border border-slate-200 dark:border-carbon-700 text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  <span className="text-[10px] leading-none">
                    {d.isToday ? 'Today' : d.weekday}
                  </span>
                  <span className="mt-1 font-mono text-xs font-semibold tabular-nums leading-none">
                    {d.dayNum}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 min-h-[44px]"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-volt-400" aria-hidden="true" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Dark
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenGoalsModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 min-h-[44px]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Goals
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Row: Calories & Water + Today's Workout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Calories & Water Card */}
        <section
          aria-label="Daily calories and water"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 flex flex-col justify-between gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Simple Calorie Ring */}
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center self-center sm:self-auto">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="9"
                  className="stroke-slate-100 dark:stroke-carbon-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringDashOffset}
                  className={`${ringStrokeClass} transition-all duration-300`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-2xl font-bold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                  {Math.abs(summary.caloriesRemaining).toLocaleString()}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-[#9BA1A6]">
                  {summary.caloriesRemaining >= 0 ? 'kcal left' : 'kcal over'}
                </span>
              </div>
            </div>

            {/* Eaten / Burned + Clean Macro Bars */}
            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-carbon-700 pb-3.5">
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Eaten</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                    {summary.caloriesConsumed.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Burned</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-volt-800 dark:text-volt-400 tabular-nums">
                    {summary.caloriesBurned.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">Goal</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                    {profile.calorieTarget.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    label: 'Protein',
                    current: summary.proteinG,
                    target: profile.proteinTargetG,
                    barClass: 'bg-volt-700 dark:bg-volt-400',
                  },
                  {
                    label: 'Carbs',
                    current: summary.carbsG,
                    target: profile.carbsTargetG,
                    barClass: 'bg-steel-700 dark:bg-steel-500',
                  },
                  {
                    label: 'Fat',
                    current: summary.fatG,
                    target: profile.fatTargetG,
                    barClass: 'bg-amber-600 dark:bg-gold-400',
                  },
                ].map((macro) => {
                  const pct = Math.min(100, Math.round((macro.current / Math.max(1, macro.target)) * 100));
                  return (
                    <div key={macro.label} className="space-y-1">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-slate-500 dark:text-[#9BA1A6]">{macro.label}</span>
                        <span className="font-mono font-medium text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                          {macro.current}/{macro.target}g
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
                        <div className={`h-full rounded-full ${macro.barClass}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Simple Water Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-carbon-700 pt-4">
            <div className="flex items-center gap-2.5 text-sm">
              <Droplets className="h-4 w-4 text-steel-700 dark:text-steel-400 shrink-0" aria-hidden="true" />
              <span className="font-medium text-[#12151A] dark:text-[#F3F5F7]">Water</span>
              <span className="font-mono text-xs text-slate-600 dark:text-[#9BA1A6] tabular-nums">
                {summary.waterMl.toLocaleString()} / {profile.waterTargetMl.toLocaleString()} ml ({waterPct}%)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 250)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-100 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                250 ml
              </button>
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 500)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-100 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                500 ml
              </button>
            </div>
          </div>
        </section>

        {/* Today's Gym Workout Card with 1-Tap Video & Start */}
        <section
          aria-label="Today's gym workout"
          className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-carbon-700 bg-carbon-900 text-white flex flex-col justify-end min-h-[260px]"
        >
          <SafeImage
            src={featuredRoutine.imageUrl ?? IMAGES.workoutHiitAdvanced}
            alt={featuredRoutine.title}
            fallbackLabel={featuredRoutine.title}
            fallbackType="workout"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D0F12]/95 via-[#111317]/65 to-[#111317]/20"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-zinc-200">
                Today&apos;s Gym Workout · {featuredRoutine.durationMin} min · {featuredRoutine.caloriesBurned} kcal
              </p>
              <h2 className="mt-1 text-xl font-semibold text-white leading-snug">
                {featuredRoutine.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onStartWorkout(featuredRoutine, true)}
                className="inline-flex items-center gap-2 rounded-xl bg-volt-400 px-4 py-2.5 text-sm font-semibold text-carbon-950 hover:bg-volt-300 transition-colors whitespace-nowrap min-h-[44px]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Start Workout
              </button>
              <button
                type="button"
                onClick={() => setShowHeroVideo(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-xs hover:bg-white/25 transition-colors whitespace-nowrap min-h-[44px]"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                Watch Video
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Simple Current Weight Box + Today's Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Quick Current Weight Card */}
        <section
          aria-label="Current weight"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-steel-700 dark:text-steel-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Current Weight</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weight')}
              className="inline-flex items-center gap-1 text-xs font-medium text-volt-800 dark:text-volt-400 hover:underline whitespace-nowrap"
            >
              History
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="font-mono text-3xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                {displayCurrentWeight ?? '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                Goal: <span className="font-mono">{displayGoalWeight}</span>
                {hasLoggedWeight && state.weights.length >= 2 && (
                  <>
                    {' · '}
                    <span className="font-mono text-volt-800 dark:text-volt-400">
                      {weightStats.totalChangeKg <= 0
                        ? `-${formatWeightNumber(Math.abs(weightStats.totalChangeKg), unit)} ${unit} lost`
                        : `+${formatWeightNumber(weightStats.totalChangeKg, unit)} ${unit}`}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickWeightSubmit} noValidate className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-carbon-700">
            <label htmlFor="quick-current-weight" className="sr-only">
              Enter current weight in {unit}
            </label>
            <input
              id="quick-current-weight"
              type="number"
              step="0.1"
              inputMode="decimal"
              value={quickWeightInput}
              onChange={(e) => {
                setQuickWeightInput(e.target.value);
                if (quickWeightError) setQuickWeightError(null);
              }}
              placeholder={`Enter weight (${unit})`}
              className="flex-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 px-3.5 py-2 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 dark:bg-zinc-100 px-4 py-2 text-xs font-semibold text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap min-h-[44px]"
            >
              Save Weight
            </button>
          </form>
          {quickWeightError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {quickWeightError}
            </p>
          )}
          {quickWeightSaved && (
            <p role="status" className="text-xs font-medium text-volt-800 dark:text-volt-400">
              Current weight saved!
            </p>
          )}
        </section>

        {/* Today's Meals Card */}
        <section
          aria-label="Meals logged today"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                Today&apos;s Meals
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                {dayMeals.length} {dayMeals.length === 1 ? 'item' : 'items'} · {summary.caloriesConsumed.toLocaleString()} kcal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('food')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-3.5 py-2 text-xs font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap min-h-[40px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Food
            </button>
          </div>

          {dayMeals.length === 0 ? (
            <div className="py-6 text-center space-y-2 border-t border-slate-100 dark:border-carbon-700">
              <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">
                No meals logged yet today. Search dosa, rice, sprouts, chicken curry, and more.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-carbon-700 border-t border-slate-100 dark:border-carbon-700">
              {dayMeals.slice(0, 6).map((meal) => (
                <li key={meal.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{meal.name}</p>
                    <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5 capitalize">
                      {meal.category} · P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g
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
      </div>

      {/* Inline Hero Workout Video Modal */}
      {showHeroVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hero-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-100 dark:border-carbon-700">
              <div className="min-w-0">
                <h3 id="hero-video-title" className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7] truncate">
                  {featuredRoutine.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6] truncate">
                  {featuredVideo.title} · {featuredVideo.channel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHeroVideo(false)}
                aria-label="Close workout video"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-[#9BA1A6] hover:bg-slate-100 dark:hover:bg-carbon-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-4">
              <YouTubeEmbed video={featuredVideo} autoLoad />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
