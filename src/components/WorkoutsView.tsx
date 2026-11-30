import React, { useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { IMAGES, WEIGHT_LOSS_WORKOUT_PLANS, WORKOUT_ROUTINES } from '../data/seedData';
import type {
  DifficultyLevel,
  EquipmentGroup,
  FitnessState,
  WorkoutCategory,
  WorkoutRoutine,
} from '../types/fitness';
import { formatWeightNumber } from '../utils/fitnessMath';
import { SafeImage } from './SafeImage';

interface WorkoutsViewProps {
  state: FitnessState;
  onStartWorkout: (routine: WorkoutRoutine, includeWarmup?: boolean) => void;
  onSelectPlan: (planId: string) => void;
  onTogglePlanDay: (planId: string, dayNumber: number) => void;
  onDeleteCompletedWorkout: (id: string) => void;
}

type CategoryFilter = 'all' | WorkoutCategory;
type LevelFilter = 'all' | DifficultyLevel;
type EquipmentFilter = 'all' | EquipmentGroup;

const CATEGORY_TABS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'All Routines' },
  { key: 'warmup', label: 'Gym Warmups' },
  { key: 'strength', label: 'Strength & Complex' },
  { key: 'hiit', label: 'Gym HIIT' },
  { key: 'core', label: 'Push-Pull & Core' },
  { key: 'cardio', label: 'Cardio Machines' },
];

const LEVEL_TABS: { key: LevelFilter; label: string }[] = [
  { key: 'all', label: 'All Levels' },
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

const EQUIPMENT_TABS: { key: EquipmentFilter; label: string }[] = [
  { key: 'all', label: 'All Equipment' },
  { key: 'barbell', label: 'Barbell & Rack' },
  { key: 'dumbbells', label: 'Dumbbells & Bench' },
  { key: 'machines_cables', label: 'Cables & Machines' },
  { key: 'cardio_conditioning', label: 'Rower, Sled & Cardio' },
];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  state,
  onStartWorkout,
  onSelectPlan,
  onTogglePlanDay,
  onDeleteCompletedWorkout,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilter>('all');
  const [expandedRoutineId, setExpandedRoutineId] = useState<string | null>(null);
  const libraryRef = useRef<HTMLElement | null>(null);

  const unit = state.profile.unit;

  const jumpToLibrary = (category: CategoryFilter, level: LevelFilter) => {
    setCategoryFilter(category);
    setLevelFilter(level);
    setEquipmentFilter('all');
    libraryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePlan =
    WEIGHT_LOSS_WORKOUT_PLANS.find((p) => p.id === state.activeWorkoutPlanId) ??
    WEIGHT_LOSS_WORKOUT_PLANS[0];

  const completedDaysCount = activePlan.schedule.filter(
    (d) => state.completedPlanDays[`${activePlan.id}-d${d.dayNumber}`]
  ).length;

  const filteredRoutines = useMemo(() => {
    return WORKOUT_ROUTINES.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (levelFilter !== 'all' && r.difficulty !== levelFilter) return false;
      if (equipmentFilter !== 'all' && !r.equipmentGroups.includes(equipmentFilter)) return false;
      return true;
    });
  }, [categoryFilter, levelFilter, equipmentFilter]);

  const warmupRoutines = useMemo(
    () => WORKOUT_ROUTINES.filter((r) => r.category === 'warmup'),
    []
  );

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">
            Gym Equipment Training · Barbell, Cables, Machines &amp; Conditioning
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Gym Workouts &amp; Plans
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => jumpToLibrary('warmup', 'all')}
            className="rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-4 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap min-h-[40px]"
          >
            Jump to Warmups
          </button>
          <button
            type="button"
            onClick={() => jumpToLibrary('all', 'advanced')}
            className="rounded-xl bg-slate-900 dark:bg-volt-400 px-4 py-2 text-xs font-semibold text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-volt-300 transition-colors whitespace-nowrap min-h-[40px]"
          >
            Advanced Gym Workouts
          </button>
        </div>
      </div>

      {/* Section 1: Multi-Week Gym Weight-Loss Workout Plans */}
      <section aria-label="Structured gym weight-loss workout plans" className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 sm:p-7 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between border-b border-slate-100 dark:border-carbon-700 pb-5">
          <div>
            <h2 className="text-xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">Gym Weight-Loss Plans</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 max-w-2xl">{activePlan.summary}</p>
            <p className="mt-2 font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
              {activePlan.weeks} weeks · {activePlan.daysPerWeek} gym days/wk · ~{activePlan.estimatedWeeklyBurn.toLocaleString()} kcal/wk · {completedDaysCount}/7 days checked
            </p>
          </div>

          <div
            role="group"
            aria-label="Select weight-loss workout plan"
            className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-carbon-900 p-1 shrink-0"
          >
            {WEIGHT_LOSS_WORKOUT_PLANS.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => onSelectPlan(plan.id)}
                aria-pressed={activePlan.id === plan.id}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[38px] ${
                  activePlan.id === plan.id
                    ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                {plan.level === 'advanced' ? 'Advanced Gym Shred' : 'Machines & Dumbbells'}
              </button>
            ))}
          </div>
        </div>

        {/* 7-Day Weekly Schedule */}
        <div className="divide-y divide-slate-100 dark:divide-carbon-700">
          {activePlan.schedule.map((day) => {
            const key = `${activePlan.id}-d${day.dayNumber}`;
            const done = !!state.completedPlanDays[key];
            const mainRoutine = day.workoutId
              ? WORKOUT_ROUTINES.find((r) => r.id === day.workoutId) ?? null
              : null;
            const warmupRoutine = day.warmupId
              ? WORKOUT_ROUTINES.find((r) => r.id === day.warmupId) ?? null
              : null;

            return (
              <div
                key={day.dayNumber}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onTogglePlanDay(activePlan.id, day.dayNumber)}
                    aria-label={`Mark ${day.label} as ${done ? 'incomplete' : 'complete'}`}
                    aria-pressed={done}
                    className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-carbon-800 transition-colors"
                  >
                    {done ? (
                      <CheckSquare className="h-5 w-5 text-volt-700 dark:text-volt-400" aria-hidden="true" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        done
                          ? 'line-through text-slate-400 dark:text-zinc-500'
                          : 'text-[#12151A] dark:text-[#F3F5F7]'
                      }`}
                    >
                      {day.label}
                    </p>
                    {mainRoutine ? (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
                        <span>{mainRoutine.equipment}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="capitalize">{mainRoutine.difficulty}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {mainRoutine.durationMin + (warmupRoutine?.durationMin ?? 0)} min total
                        </span>
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">{day.recoveryNote}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-12 sm:pl-0 shrink-0">
                  {mainRoutine ? (
                    <button
                      type="button"
                      onClick={() => onStartWorkout(mainRoutine, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-zinc-100 px-3.5 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap min-h-[40px]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Start Day {day.dayNumber}
                    </button>
                  ) : warmupRoutine ? (
                    <button
                      type="button"
                      onClick={() => onStartWorkout(warmupRoutine, false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap min-h-[40px]"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Run Warmup
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Dedicated Gym Equipment Warmups Feature Strip */}
      <section aria-label="Gym warmup routines" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-carbon-700 bg-carbon-900 min-h-[240px] flex flex-col justify-end">
          <SafeImage
            src={IMAGES.workoutWarmupMobility}
            alt="Gym floor dynamic warmup and mobility preparation"
            fallbackLabel="Gym Warmups"
            fallbackType="workout"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D0F12]/94 via-[#111317]/60 to-[#111317]/20"
            aria-hidden="true"
          />
          <div className="relative z-10 p-6 text-white">
            <p className="text-xs font-medium text-zinc-200">Pre-Lift Gym Protocol · 6–8 min</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">
              Gym Warmups &amp; Mobility Prep
            </h2>
            <p className="mt-1.5 text-sm text-zinc-200 leading-relaxed">
              Use the rower, incline treadmill, cable pulley, and empty barbell to activate joints before loading heavy plates.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 divide-y divide-slate-100 dark:divide-carbon-700 flex flex-col justify-between">
          {warmupRoutines.map((w) => (
            <div
              key={w.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
                  <span>{w.focus}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{w.durationMin} min</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{w.exercises.length} drills</span>
                </p>
                <h3 className="mt-0.5 text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">{w.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-[#9BA1A6]">
                  Equipment: <span className="font-medium text-slate-800 dark:text-zinc-200">{w.equipment}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartWorkout(w, false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-4 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:border-volt-700 dark:hover:border-volt-400 hover:text-volt-800 dark:hover:text-volt-400 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Start Warmup
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Full Filterable Gym Workout Library */}
      <section ref={libraryRef} aria-label="Gym workout library" className="space-y-5 scroll-mt-20">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">Gym Workout Library</h2>
              <p className="text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                Showing {filteredRoutines.length} of {WORKOUT_ROUTINES.length} equipment-based sessions
              </p>
            </div>

            {/* Difficulty Level Filter */}
            <div
              role="group"
              aria-label="Filter workouts by difficulty level"
              className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1 self-start lg:self-auto"
            >
              {LEVEL_TABS.map((lvl) => (
                <button
                  key={lvl.key}
                  type="button"
                  onClick={() => setLevelFilter(lvl.key)}
                  aria-pressed={levelFilter === lvl.key}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                    levelFilter === lvl.key
                      ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                      : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category + Equipment Filters */}
          <div className="flex flex-col gap-2.5 items-start">
            <div
              role="group"
              aria-label="Filter workouts by type"
              className="flex items-center gap-1 overflow-x-auto max-w-full rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
            >
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCategoryFilter(tab.key)}
                  aria-pressed={categoryFilter === tab.key}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    categoryFilter === tab.key
                      ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Filter workouts by gym equipment"
              className="flex items-center gap-1 overflow-x-auto max-w-full rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
            >
              {EQUIPMENT_TABS.map((eq) => (
                <button
                  key={eq.key}
                  type="button"
                  onClick={() => setEquipmentFilter(eq.key)}
                  aria-pressed={equipmentFilter === eq.key}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    equipmentFilter === eq.key
                      ? 'bg-white dark:bg-carbon-800 text-volt-800 dark:text-volt-400 shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                  }`}
                >
                  {eq.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredRoutines.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-10 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">
              No gym workouts match that combination of type, level, and equipment.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setLevelFilter('all');
                setEquipmentFilter('all');
              }}
              className="mt-3 rounded-xl bg-slate-900 dark:bg-zinc-100 px-4 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredRoutines.map((routine) => {
              const isExpanded = expandedRoutineId === routine.id;
              const isAdvanced = routine.difficulty === 'advanced';
              return (
                <article
                  key={routine.id}
                  className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-medium capitalize ${
                          isAdvanced
                            ? 'text-volt-800 dark:text-volt-400'
                            : 'text-slate-500 dark:text-[#9BA1A6]'
                        }`}
                      >
                        {routine.difficulty} · {routine.category === 'warmup' ? 'Gym Warmup' : routine.category.toUpperCase()}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-[#9BA1A6] tabular-nums">
                        {routine.durationMin} min · {routine.caloriesBurned} kcal
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">{routine.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">{routine.description}</p>

                    <p className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-[#9BA1A6] pt-1">
                      <Dumbbell className="h-3.5 w-3.5 text-slate-400 dark:text-[#9BA1A6] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <span className="font-medium text-slate-800 dark:text-zinc-200">Equipment: </span>
                        {routine.equipment}
                      </span>
                    </p>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-100 dark:border-carbon-700 space-y-2.5">
                        <p className="text-xs font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                          Gym Movements ({routine.exercises.length})
                        </p>
                        <ol className="space-y-2 text-xs text-slate-600 dark:text-zinc-300">
                          {routine.exercises.map((ex, idx) => (
                            <li key={ex.id} className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                                  {idx + 1}. {ex.name}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-[#9BA1A6] truncate">{ex.equipment}</p>
                              </div>
                              <span className="font-mono text-slate-500 dark:text-[#9BA1A6] tabular-nums shrink-0">
                                {ex.sets}× {ex.repsOrDuration}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-carbon-700">
                    <button
                      type="button"
                      onClick={() => setExpandedRoutineId(isExpanded ? null : routine.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white min-h-[40px]"
                    >
                      {isExpanded ? (
                        <>
                          Hide Movements
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          Preview ({routine.exercises.length})
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartWorkout(routine, routine.category !== 'warmup')}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[40px] ${
                        isAdvanced
                          ? 'bg-volt-800 hover:bg-volt-700 text-white dark:bg-volt-400 dark:hover:bg-volt-300 dark:text-carbon-950'
                          : 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-zinc-100 dark:hover:bg-white dark:text-carbon-950'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Start Session
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 4: Completed Gym Sessions History */}
      <section
        aria-label="Completed workout history"
        className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6"
      >
        <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-carbon-700 pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Completed Gym Sessions</h2>
            <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
              Calories burned and lifted volume sync automatically to your daily log
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
            {state.completedWorkouts.length} logged
          </span>
        </div>

        {state.completedWorkouts.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
            Complete a guided gym session to log calories burned and total volume lifted.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
            {state.completedWorkouts.map((cw) => (
              <li key={cw.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{cw.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
                    <span className="font-mono tabular-nums">{cw.date}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="capitalize">{cw.difficulty}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{cw.durationMin} min</span>
                    {cw.totalVolumeKg && cw.totalVolumeKg > 0 ? (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                          {Math.round(formatWeightNumber(cw.totalVolumeKg, unit)).toLocaleString()} {unit} volume
                        </span>
                      </>
                    ) : null}
                    {cw.includedWarmup && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>Warmup included</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-volt-800 dark:text-volt-400 tabular-nums">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    {cw.caloriesBurned} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCompletedWorkout(cw.id)}
                    aria-label={`Delete completed session '${cw.title}'`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
