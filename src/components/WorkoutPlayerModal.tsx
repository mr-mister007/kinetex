import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Pause,
  Play,
  RotateCcw,
  Video,
  X,
} from 'lucide-react';
import { WORKOUT_ROUTINES } from '../data/seedData';
import type { CompletedWorkout, ExerciseItem, WeightUnit, WorkoutRoutine } from '../types/fitness';
import {
  computeSessionVolumeKg,
  formatWeightNumber,
  lbsToKg,
  type LoggedSetEntry,
} from '../utils/fitnessMath';
import { getExerciseVideo } from '../utils/youtube';
import { YouTubeEmbed } from './YouTubeEmbed';

interface WorkoutPlayerModalProps {
  routine: WorkoutRoutine;
  initialIncludeWarmup: boolean;
  selectedDate: string;
  unit: WeightUnit;
  onClose: () => void;
  onComplete: (workout: Omit<CompletedWorkout, 'id' | 'completedAt'>) => void;
}

interface SessionStep {
  phase: 'Gym Warmup' | 'Main Gym Lift';
  exercise: ExerciseItem;
}

export const WorkoutPlayerModal: React.FC<WorkoutPlayerModalProps> = ({
  routine,
  initialIncludeWarmup,
  selectedDate,
  unit,
  onClose,
  onComplete,
}) => {
  const recommendedWarmup = useMemo(() => {
    if (routine.category === 'warmup') return null;
    return (
      WORKOUT_ROUTINES.find((r) => r.id === routine.recommendedWarmupId) ??
      WORKOUT_ROUTINES.find((r) => r.id === 'warmup-full-mobility') ??
      null
    );
  }, [routine]);

  const [includeWarmup, setIncludeWarmup] = useState<boolean>(
    initialIncludeWarmup && !!recommendedWarmup
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [setLogs, setSetLogs] = useState<Record<string, LoggedSetEntry>>({});
  const [timerMode, setTimerMode] = useState<'work' | 'rest'>('work');
  const [isRunning, setIsRunning] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const steps: SessionStep[] = useMemo(() => {
    const list: SessionStep[] = [];
    if (includeWarmup && recommendedWarmup) {
      recommendedWarmup.exercises.forEach((ex) => {
        list.push({ phase: 'Gym Warmup', exercise: ex });
      });
    }
    routine.exercises.forEach((ex) => {
      list.push({
        phase: routine.category === 'warmup' ? 'Gym Warmup' : 'Main Gym Lift',
        exercise: ex,
      });
    });
    return list;
  }, [includeWarmup, recommendedWarmup, routine]);

  // Pre-seed default gym weights & reps for every set so users can log or adjust quickly
  useEffect(() => {
    setSetLogs((prev) => {
      const next = { ...prev };
      for (const s of steps) {
        for (let i = 1; i <= s.exercise.sets; i++) {
          const key = `${s.exercise.id}-s${i}`;
          if (!next[key]) {
            next[key] = {
              completed: false,
              loadKg: s.exercise.defaultLoadKg ?? 0,
              reps: s.exercise.defaultReps ?? 0,
            };
          }
        }
      }
      return next;
    });
  }, [steps]);

  const safeStepIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIdx];

  const [secondsLeft, setSecondsLeft] = useState<number>(
    currentStep?.exercise.durationSec ?? 40
  );

  useEffect(() => {
    setShowVideo(false);
  }, [safeStepIdx]);

  useEffect(() => {
    if (!currentStep) return;
    setIsRunning(false);
    setSecondsLeft(
      timerMode === 'work' ? currentStep.exercise.durationSec : currentStep.exercise.restSec
    );
  }, [safeStepIdx, timerMode, currentStep]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const totalDurationMin =
    routine.durationMin + (includeWarmup && recommendedWarmup ? recommendedWarmup.durationMin : 0);
  const totalCaloriesBurned =
    routine.caloriesBurned +
    (includeWarmup && recommendedWarmup ? recommendedWarmup.caloriesBurned : 0);

  const toggleSet = (exerciseId: string, setNum: number) => {
    const key = `${exerciseId}-s${setNum}`;
    setSetLogs((prev) => {
      const existing = prev[key] ?? { completed: false, loadKg: 0, reps: 0 };
      return {
        ...prev,
        [key]: { ...existing, completed: !existing.completed },
      };
    });
  };

  const updateSetField = (
    exerciseId: string,
    setNum: number,
    field: 'load' | 'reps',
    rawValue: string
  ) => {
    const key = `${exerciseId}-s${setNum}`;
    const num = Math.max(0, Number(rawValue) || 0);
    setSetLogs((prev) => {
      const existing = prev[key] ?? { completed: false, loadKg: 0, reps: 0 };
      if (field === 'load') {
        return {
          ...prev,
          [key]: { ...existing, loadKg: unit === 'lbs' ? lbsToKg(num) : num },
        };
      }
      return {
        ...prev,
        [key]: { ...existing, reps: Math.round(num) },
      };
    });
  };

  const totalSets = steps.reduce((acc, s) => acc + s.exercise.sets, 0);
  const doneSetsCount = Object.values(setLogs).filter((s) => s.completed).length;
  const sessionVolumeKg = computeSessionVolumeKg(setLogs);
  const displayVolume = Math.round(formatWeightNumber(sessionVolumeKg, unit));

  const handleFinish = () => {
    onComplete({
      date: selectedDate,
      routineId: routine.id,
      title: routine.title,
      category: routine.category,
      difficulty: routine.difficulty,
      durationMin: totalDurationMin,
      caloriesBurned: totalCaloriesBurned,
      totalVolumeKg: sessionVolumeKg > 0 ? sessionVolumeKg : undefined,
      includedWarmup: includeWarmup && !!recommendedWarmup,
    });
    onClose();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!currentStep) return null;

  const isWeightedExercise =
    (currentStep.exercise.defaultLoadKg ?? 0) > 0 || (currentStep.exercise.defaultReps ?? 0) > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workout-player-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 shadow-2xl flex flex-col">
        {/* Top Modal Header */}
        <div className="shrink-0 flex items-start justify-between gap-4 border-b border-slate-100 dark:border-carbon-700 p-5 sm:p-6">
          <div>
            <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
              <span>{currentStep.phase}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Movement {safeStepIdx + 1} of {steps.length}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {totalDurationMin} min · {totalCaloriesBurned} kcal
              </span>
            </p>
            <h2 id="workout-player-title" className="mt-1 text-xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">
              {routine.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout player"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-[#9BA1A6] hover:bg-slate-100 dark:hover:bg-carbon-800 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Optional Recommended Gym Warmup Toggle */}
        {recommendedWarmup && (
          <div className="shrink-0 flex items-center justify-between gap-3 bg-slate-50 dark:bg-carbon-900 px-5 sm:px-6 py-3 border-b border-slate-100 dark:border-carbon-700">
            <div className="text-xs">
              <span className="font-medium text-[#12151A] dark:text-[#F3F5F7]">
                Include {recommendedWarmup.title}
              </span>
              <span className="ml-2 text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                +{recommendedWarmup.durationMin} min · +{recommendedWarmup.caloriesBurned} kcal
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeWarmup}
              onClick={() => {
                setIncludeWarmup((prev) => !prev);
                setStepIdx(0);
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                includeWarmup ? 'bg-volt-700 dark:bg-volt-400' : 'bg-slate-300 dark:bg-carbon-700'
              }`}
            >
              <span className="sr-only">Toggle recommended warmup</span>
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-carbon-950 transition-transform ${
                  includeWarmup ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        )}

        {/* Active Exercise Stage */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Progress & Volume Bar */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500 dark:text-[#9BA1A6]">
              <span>
                Session progress ·{' '}
                <span className="font-mono font-medium text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                  {displayVolume.toLocaleString()} {unit} lifted
                </span>
              </span>
              <span className="font-mono tabular-nums">
                {doneSetsCount} / {totalSets} sets checked
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
              <div
                className="h-full rounded-full bg-volt-700 dark:bg-volt-400 transition-all duration-200"
                style={{ width: `${Math.round(((safeStepIdx + 1) / steps.length) * 100)}%` }}
              />
            </div>
          </div>

          {/* Current Movement Detail */}
          <div className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-slate-50/70 dark:bg-carbon-900 p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-volt-800 dark:text-volt-400">
                {currentStep.phase} · {currentStep.exercise.targetMuscles}
              </p>
              <h3 className="text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                {currentStep.exercise.name}
              </h3>
              <p className="flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-zinc-200 pt-0.5">
                <Dumbbell className="h-4 w-4 text-slate-500 dark:text-[#9BA1A6] shrink-0" aria-hidden="true" />
                <span>Equipment: {currentStep.exercise.equipment}</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-[#9BA1A6] font-mono tabular-nums">
                Target: {currentStep.exercise.sets} sets × {currentStep.exercise.repsOrDuration} · Rest{' '}
                {currentStep.exercise.restSec}s
              </p>
            </div>

            <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
              <span className="font-medium text-[#12151A] dark:text-[#F3F5F7]">Coaching cue: </span>
              {currentStep.exercise.cue}
            </p>

            {/* Exercise Form Video Toggle */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowVideo((v) => !v)}
                aria-expanded={showVideo}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors min-h-[40px] ${
                  showVideo
                    ? 'border-volt-700 dark:border-volt-400 bg-volt-50 dark:bg-volt-400/12 text-volt-800 dark:text-volt-400'
                    : 'border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 text-[#12151A] dark:text-[#F3F5F7] hover:border-slate-300 dark:hover:border-carbon-600'
                }`}
              >
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                {showVideo ? 'Hide Video' : 'Watch Form Video'}
              </button>

              {showVideo && (
                <YouTubeEmbed
                  video={getExerciseVideo(currentStep.exercise.name, routine.id)}
                  autoLoad
                  compact
                />
              )}
            </div>

            {/* Interval / Rest Timer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200/80 dark:border-carbon-700 pt-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-carbon-800 p-1">
                  <button
                    type="button"
                    onClick={() => setTimerMode('work')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      timerMode === 'work'
                        ? 'bg-white dark:bg-carbon-850 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                        : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                    }`}
                  >
                    Work
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerMode('rest')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      timerMode === 'rest'
                        ? 'bg-white dark:bg-carbon-850 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                        : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                    }`}
                  >
                    Rest
                  </button>
                </div>

                <span
                  aria-live="off"
                  className="font-mono text-3xl font-semibold text-[#12151A] dark:text-steel-400 tabular-nums"
                >
                  {formatTimer(secondsLeft)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-zinc-100 px-4 py-2.5 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors min-h-[42px]"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      {secondsLeft === 0 ? 'Restart' : 'Start Timer'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setSecondsLeft(
                      timerMode === 'work'
                        ? currentStep.exercise.durationSec
                        : currentStep.exercise.restSec
                    );
                  }}
                  aria-label="Reset interval timer"
                  className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-carbon-800"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Per-Set Weight & Reps Gym Logger */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-carbon-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-zinc-300">
                <span>Log sets &amp; load</span>
                {isWeightedExercise && (
                  <span className="font-mono text-[11px] text-slate-500 dark:text-[#9BA1A6]">
                    Load ({unit}) × Reps
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {Array.from({ length: currentStep.exercise.sets }, (_, i) => i + 1).map((setNum) => {
                  const key = `${currentStep.exercise.id}-s${setNum}`;
                  const entry = setLogs[key] ?? {
                    completed: false,
                    loadKg: currentStep.exercise.defaultLoadKg ?? 0,
                    reps: currentStep.exercise.defaultReps ?? 0,
                  };
                  const displayLoad =
                    entry.loadKg > 0 ? Math.round(formatWeightNumber(entry.loadKg, unit)) : '';

                  return (
                    <div
                      key={setNum}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                        entry.completed
                          ? 'border-volt-200 dark:border-volt-400/35 bg-volt-50/70 dark:bg-volt-400/10'
                          : 'border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-slate-700 dark:text-zinc-200 w-12">
                        Set {setNum}
                      </span>

                      {isWeightedExercise ? (
                        <div className="flex items-center gap-2 flex-1 justify-end sm:justify-start">
                          <label className="sr-only" htmlFor={`${key}-load`}>
                            Set {setNum} load in {unit}
                          </label>
                          <input
                            id={`${key}-load`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            value={displayLoad}
                            onChange={(e) =>
                              updateSetField(currentStep.exercise.id, setNum, 'load', e.target.value)
                            }
                            placeholder={unit}
                            className="w-20 rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2.5 py-1.5 font-mono text-xs text-[#12151A] dark:text-[#F3F5F7] tabular-nums min-h-[36px]"
                          />
                          <span className="text-xs text-slate-400 dark:text-[#9BA1A6]">{unit} ×</span>
                          <label className="sr-only" htmlFor={`${key}-reps`}>
                            Set {setNum} reps
                          </label>
                          <input
                            id={`${key}-reps`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={entry.reps || ''}
                            onChange={(e) =>
                              updateSetField(currentStep.exercise.id, setNum, 'reps', e.target.value)
                            }
                            placeholder="reps"
                            className="w-16 rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-2.5 py-1.5 font-mono text-xs text-[#12151A] dark:text-[#F3F5F7] tabular-nums min-h-[36px]"
                          />
                          <span className="text-xs text-slate-400 dark:text-[#9BA1A6] hidden sm:inline">reps</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 dark:text-[#9BA1A6] font-mono flex-1">
                          {currentStep.exercise.repsOrDuration}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleSet(currentStep.exercise.id, setNum)}
                        aria-pressed={entry.completed}
                        aria-label={`Set ${setNum}`}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors min-h-[36px] shrink-0 ${
                          entry.completed
                            ? 'bg-volt-800 dark:bg-volt-400 text-white dark:text-carbon-950 font-semibold'
                            : 'bg-slate-100 dark:bg-carbon-800 text-slate-800 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-carbon-700'
                        }`}
                      >
                        {entry.completed && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {entry.completed ? 'Done' : 'Check'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Step Navigation & Complete Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-carbon-700 bg-white dark:bg-carbon-850">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={safeStepIdx === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 disabled:opacity-40 min-h-[44px]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              disabled={safeStepIdx >= steps.length - 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 disabled:opacity-40 min-h-[44px]"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex items-center gap-2 rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap min-h-[44px]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Complete &amp; Log ({totalCaloriesBurned} kcal)
          </button>
        </div>
      </div>
    </div>
  );
};
