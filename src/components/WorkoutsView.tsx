import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Play,
  Square,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { WEIGHT_LOSS_WORKOUT_PLANS, WORKOUT_ROUTINES } from '../data/seedData';
import type { DifficultyLevel, FitnessState, WorkoutRoutine } from '../types/fitness';
import { formatWeightNumber } from '../utils/fitnessMath';
import { getExerciseVideo, getRoutineVideo } from '../utils/youtube';
import { YouTubeEmbed } from './YouTubeEmbed';

interface WorkoutsViewProps {
  state: FitnessState;
  onStartWorkout: (routine: WorkoutRoutine, includeWarmup?: boolean) => void;
  onSelectPlan: (planId: string) => void;
  onTogglePlanDay: (planId: string, dayNumber: number) => void;
  onDeleteCompletedWorkout: (id: string) => void;
}

type SectionTab = 'workouts' | 'warmups' | 'plan';
type LevelFilter = 'all' | DifficultyLevel;

const LEVEL_OPTIONS: { key: LevelFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  state,
  onStartWorkout,
  onSelectPlan,
  onTogglePlanDay,
  onDeleteCompletedWorkout,
}) => {
  const [section, setSection] = useState<SectionTab>('workouts');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [videoRoutineId, setVideoRoutineId] = useState<string | null>(null);
  const [expandedRoutineId, setExpandedRoutineId] = useState<string | null>(null);
  const [activeExerciseVideo, setActiveExerciseVideo] = useState<{
    exerciseName: string;
    routineId: string;
  } | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const unit = state.profile.unit;

  const mainRoutines = useMemo(() => {
    return WORKOUT_ROUTINES.filter((r) => {
      if (r.category === 'warmup') return false;
      if (levelFilter !== 'all' && r.difficulty !== levelFilter) return false;
      return true;
    });
  }, [levelFilter]);

  const warmupRoutines = useMemo(
    () => WORKOUT_ROUTINES.filter((r) => r.category === 'warmup'),
    []
  );

  const activePlan =
    WEIGHT_LOSS_WORKOUT_PLANS.find((p) => p.id === state.activeWorkoutPlanId) ??
    WEIGHT_LOSS_WORKOUT_PLANS[0];

  const completedDaysCount = activePlan.schedule.filter(
    (d) => state.completedPlanDays[`${activePlan.id}-d${d.dayNumber}`]
  ).length;

  const renderRoutineCard = (routine: WorkoutRoutine, isWarmup: boolean) => {
    const isVideoOpen = videoRoutineId === routine.id;
    const isExpanded = expandedRoutineId === routine.id;
    const routineVideo = getRoutineVideo(routine.id);

    return (
      <article
        key={routine.id}
        className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={`font-medium capitalize ${
                routine.difficulty === 'advanced'
                  ? 'text-volt-800 dark:text-volt-400'
                  : 'text-slate-500 dark:text-[#9BA1A6]'
              }`}
            >
              {isWarmup ? 'Gym Warmup' : routine.difficulty}
            </span>
            <span className="font-mono text-slate-500 dark:text-[#9BA1A6] tabular-nums">
              {routine.durationMin} min · {routine.caloriesBurned} kcal
            </span>
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">
              {routine.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
              {routine.description}
            </p>
          </div>

          <p className="flex items-start gap-1.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
            <Dumbbell className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{routine.equipment}</span>
          </p>

          {/* Inline YouTube Workout Video */}
          {isVideoOpen && (
            <div className="pt-1">
              <YouTubeEmbed video={routineVideo} autoLoad />
            </div>
          )}

          {/* Expandable Exercise List with 1-tap Form Video */}
          {isExpanded && (
            <div className="pt-3 border-t border-slate-100 dark:border-carbon-700 space-y-2">
              <p className="text-xs font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                Exercises ({routine.exercises.length})
              </p>
              <ol className="divide-y divide-slate-100 dark:divide-carbon-700 text-xs">
                {routine.exercises.map((ex, idx) => (
                  <li key={ex.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                        {idx + 1}. {ex.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                        {ex.sets} × {ex.repsOrDuration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveExerciseVideo({
                          exerciseName: ex.name,
                          routineId: routine.id,
                        })
                      }
                      aria-label={`Watch form video for ${ex.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-carbon-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 hover:border-volt-700 dark:hover:border-volt-400 hover:text-volt-800 dark:hover:text-volt-400 shrink-0 min-h-[34px]"
                    >
                      <Video className="h-3 w-3" aria-hidden="true" />
                      Form
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Clean Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-carbon-700">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVideoRoutineId(isVideoOpen ? null : routine.id)}
              aria-expanded={isVideoOpen}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap min-h-[40px] ${
                isVideoOpen
                  ? 'border-volt-700 dark:border-volt-400 bg-volt-50 dark:bg-volt-400/12 text-volt-800 dark:text-volt-400'
                  : 'border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-[#12151A] dark:text-[#F3F5F7] hover:border-slate-300 dark:hover:border-carbon-600'
              }`}
            >
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              {isVideoOpen ? 'Hide Video' : 'Watch Video'}
            </button>

            <button
              type="button"
              onClick={() => setExpandedRoutineId(isExpanded ? null : routine.id)}
              aria-expanded={isExpanded}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap min-h-[40px]"
            >
              Exercises ({routine.exercises.length})
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onStartWorkout(routine, !isWarmup)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-4 py-2 text-xs font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap min-h-[40px]"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            {isWarmup ? 'Start Warmup' : 'Start'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      {/* Clean Header + 3-Tab Mode Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Gym Workouts
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
            Watch real YouTube workout guides or start a timed gym session
          </p>
        </div>

        <div
          role="group"
          aria-label="Workout section"
          className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1 self-start sm:self-auto"
        >
          {(
            [
              { id: 'workouts', label: 'Workouts' },
              { id: 'warmups', label: 'Warmups' },
              { id: 'plan', label: 'Weekly Plan' },
            ] as { id: SectionTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              aria-pressed={section === tab.id}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                section === tab.id
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950'
                  : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Workouts */}
      {section === 'workouts' && (
        <div className="space-y-5">
          <div
            role="group"
            aria-label="Filter workouts by difficulty"
            className="flex flex-wrap items-center gap-1.5"
          >
            {LEVEL_OPTIONS.map((lvl) => (
              <button
                key={lvl.key}
                type="button"
                onClick={() => setLevelFilter(lvl.key)}
                aria-pressed={levelFilter === lvl.key}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  levelFilter === lvl.key
                    ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                    : 'border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {mainRoutines.map((routine) => renderRoutineCard(routine, false))}
          </div>
        </div>
      )}

      {/* Tab 2: Warmups */}
      {section === 'warmups' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-zinc-300">
            Spend 6–8 minutes activating joints and muscles before lifting weights.
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {warmupRoutines.map((warmup) => renderRoutineCard(warmup, true))}
          </div>
        </div>
      )}

      {/* Tab 3: Weekly Plan */}
      {section === 'plan' && (
        <section
          aria-label="Weekly gym schedule"
          className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-carbon-700 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                {activePlan.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5 font-mono tabular-nums">
                {activePlan.daysPerWeek} gym days/wk · ~{activePlan.estimatedWeeklyBurn.toLocaleString()} kcal/wk · {completedDaysCount}/7 done
              </p>
            </div>

            <div
              role="group"
              aria-label="Select workout plan"
              className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-carbon-900 p-1 self-start sm:self-auto"
            >
              {WEIGHT_LOSS_WORKOUT_PLANS.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onSelectPlan(plan.id)}
                  aria-pressed={activePlan.id === plan.id}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                    activePlan.id === plan.id
                      ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6]'
                  }`}
                >
                  {plan.level === 'advanced' ? 'Advanced Shred' : 'Machines & Dumbbells'}
                </button>
              ))}
            </div>
          </div>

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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onTogglePlanDay(activePlan.id, day.dayNumber)}
                      aria-label={`Mark ${day.label} as ${done ? 'incomplete' : 'complete'}`}
                      aria-pressed={done}
                      className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-carbon-800"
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
                      <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                        {mainRoutine
                          ? `${mainRoutine.durationMin} min · ${mainRoutine.equipment}`
                          : day.recoveryNote}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-12 sm:pl-0 shrink-0">
                    {mainRoutine ? (
                      <button
                        type="button"
                        onClick={() => onStartWorkout(mainRoutine, true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-zinc-100 px-3.5 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap min-h-[40px]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Start Day {day.dayNumber}
                      </button>
                    ) : warmupRoutine ? (
                      <button
                        type="button"
                        onClick={() => onStartWorkout(warmupRoutine, false)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 whitespace-nowrap min-h-[40px]"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Warmup
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quiet Collapsible Completed Sessions Log */}
      <section
        aria-label="Completed workout history"
        className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-5 sm:px-6 py-4"
      >
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          aria-expanded={showHistory}
          className="flex w-full items-center justify-between gap-3 text-left min-h-[36px]"
        >
          <span className="text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7]">
            Completed Sessions ({state.completedWorkouts.length})
          </span>
          {showHistory ? (
            <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {showHistory && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-carbon-700">
            {state.completedWorkouts.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
                Completed gym sessions will appear here automatically.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
                {state.completedWorkouts.map((cw) => (
                  <li key={cw.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">
                        {cw.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                        {cw.date} · {cw.durationMin} min
                        {cw.totalVolumeKg && cw.totalVolumeKg > 0
                          ? ` · ${Math.round(formatWeightNumber(cw.totalVolumeKg, unit)).toLocaleString()} ${unit} lifted`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-volt-800 dark:text-volt-400 tabular-nums">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                        {cw.caloriesBurned} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteCompletedWorkout(cw.id)}
                        aria-label={`Delete completed session '${cw.title}'`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Exercise Form Video Modal */}
      {activeExerciseVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exercise-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-100 dark:border-carbon-700">
              <div className="min-w-0">
                <h3
                  id="exercise-video-title"
                  className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7] truncate"
                >
                  {activeExerciseVideo.exerciseName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">YouTube Form Guide</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveExerciseVideo(null)}
                aria-label="Close form video"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-[#9BA1A6] hover:bg-slate-100 dark:hover:bg-carbon-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-4">
              <YouTubeEmbed
                video={getExerciseVideo(
                  activeExerciseVideo.exerciseName,
                  activeExerciseVideo.routineId
                )}
                autoLoad
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
