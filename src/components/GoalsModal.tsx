import React, { useState } from 'react';
import { Calculator, Check, ChevronDown, ChevronUp, Copy, KeyRound, Moon, Sun, X } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { ActivityLevel, SexType, UserProfile } from '../types/fitness';
import { isValidProfileIdFormat } from '../utils/firestoreSanitizers';
import {
  calculateRecommendedCalorieTarget,
  calculateTDEE,
  formatWeightNumber,
  lbsToKg,
} from '../utils/fitnessMath';

interface GoalsModalProps {
  profile: UserProfile;
  currentWeightKg: number | null;
  profileId?: string;
  onSwitchProfileId?: (nextId: string) => boolean;
  theme?: ThemeMode;
  onSetTheme?: (next: ThemeMode) => void;
  onSave: (patch: Partial<UserProfile>, updatedCurrentWeightKg?: number) => void;
  onClose: () => void;
}

export const GoalsModal: React.FC<GoalsModalProps> = ({
  profile,
  currentWeightKg,
  profileId,
  onSwitchProfileId,
  theme = 'dark',
  onSetTheme,
  onSave,
  onClose,
}) => {
  const unit = profile.unit;
  const initialCurrentDisplay =
    currentWeightKg != null
      ? String(formatWeightNumber(currentWeightKg, unit))
      : String(formatWeightNumber(profile.startWeightKg, unit));
  const initialGoalDisplay = String(formatWeightNumber(profile.goalWeightKg, unit));

  const [currentWeightInput, setCurrentWeightInput] = useState(initialCurrentDisplay);
  const [goalWeightInput, setGoalWeightInput] = useState(initialGoalDisplay);
  const [sex, setSex] = useState<SexType>(profile.sex);
  const [age, setAge] = useState(String(profile.age));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [weeklyLossGoalKg, setWeeklyLossGoalKg] = useState(String(profile.weeklyLossGoalKg));
  const [calorieTarget, setCalorieTarget] = useState(String(profile.calorieTarget));
  const [proteinTargetG, setProteinTargetG] = useState(String(profile.proteinTargetG));
  const [carbsTargetG, setCarbsTargetG] = useState(String(profile.carbsTargetG));
  const [fatTargetG, setFatTargetG] = useState(String(profile.fatTargetG));
  const [waterTargetMl, setWaterTargetMl] = useState(String(profile.waterTargetMl));

  const [showAdvancedTargets, setShowAdvancedTargets] = useState(false);
  const [showSyncSection, setShowSyncSection] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [syncKeyInput, setSyncKeyInput] = useState('');
  const [syncKeyError, setSyncKeyError] = useState<string | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);

  const parsedCurrentRaw = Number(currentWeightInput);
  const effectiveCurrentKg =
    Number.isFinite(parsedCurrentRaw) && parsedCurrentRaw > 0
      ? unit === 'lbs'
        ? lbsToKg(parsedCurrentRaw)
        : parsedCurrentRaw
      : currentWeightKg ?? profile.startWeightKg;

  const parsedGoalRaw = Number(goalWeightInput);
  const effectiveGoalKg =
    Number.isFinite(parsedGoalRaw) && parsedGoalRaw > 0
      ? unit === 'lbs'
        ? lbsToKg(parsedGoalRaw)
        : parsedGoalRaw
      : profile.goalWeightKg;

  const computedTdee = calculateTDEE(
    effectiveCurrentKg,
    Number(heightCm) || profile.heightCm,
    Number(age) || profile.age,
    sex,
    activityLevel
  );

  const recommendedCals = calculateRecommendedCalorieTarget(
    computedTdee,
    Number(weeklyLossGoalKg) || 0.5,
    sex
  );

  const handleApplyRecommended = () => {
    const cals = recommendedCals;
    const pro = Math.round(Math.max(100, Math.min(220, effectiveGoalKg * 2.0)));
    const fat = Math.round((cals * 0.27) / 9);
    const carbs = Math.max(50, Math.round((cals - pro * 4 - fat * 9) / 4));
    setCalorieTarget(String(cals));
    setProteinTargetG(String(pro));
    setCarbsTargetG(String(carbs));
    setFatTargetG(String(fat));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const minKg = 30;
    const maxKg = 250;
    if (
      !Number.isFinite(parsedCurrentRaw) ||
      effectiveCurrentKg < minKg ||
      effectiveCurrentKg > maxKg
    ) {
      setWeightError(
        unit === 'lbs'
          ? 'Enter a valid current weight between 66 and 550 lbs.'
          : 'Enter a valid current weight between 30 and 250 kg.'
      );
      return;
    }

    setWeightError(null);
    const roundedCurrentKg = Math.round(effectiveCurrentKg * 10) / 10;
    const roundedGoalKg = Math.round(Math.max(35, Math.min(220, effectiveGoalKg)) * 10) / 10;

    onSave(
      {
        sex,
        age: Math.max(15, Math.min(95, Number(age) || profile.age)),
        heightCm: Math.max(120, Math.min(230, Number(heightCm) || profile.heightCm)),
        startWeightKg: currentWeightKg == null ? roundedCurrentKg : profile.startWeightKg,
        goalWeightKg: roundedGoalKg,
        activityLevel,
        weeklyLossGoalKg: Math.max(0.1, Math.min(1.2, Number(weeklyLossGoalKg) || 0.5)),
        calorieTarget: Math.max(1200, Math.min(5000, Number(calorieTarget) || profile.calorieTarget)),
        proteinTargetG: Math.max(50, Math.min(350, Number(proteinTargetG) || profile.proteinTargetG)),
        carbsTargetG: Math.max(30, Math.min(600, Number(carbsTargetG) || profile.carbsTargetG)),
        fatTargetG: Math.max(25, Math.min(200, Number(fatTargetG) || profile.fatTargetG)),
        waterTargetMl: Math.max(1000, Math.min(6000, Number(waterTargetMl) || profile.waterTargetMl)),
      },
      roundedCurrentKg
    );
    onClose();
  };

  const handleCopySyncKey = async () => {
    if (!profileId) return;
    try {
      await navigator.clipboard.writeText(profileId);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      setSyncKeyError('Copy failed. Select and copy the key manually.');
    }
  };

  const handleLoadSyncKey = () => {
    if (!onSwitchProfileId) return;
    const trimmed = syncKeyInput.trim();
    if (!isValidProfileIdFormat(trimmed)) {
      setSyncKeyError('Key must start with kinetix_ and be at least 24 characters.');
      return;
    }
    const switched = onSwitchProfileId(trimmed);
    if (!switched) {
      setSyncKeyError('Unable to load that Sync Key. Check the key and try again.');
      return;
    }
    setSyncKeyError(null);
    setSyncKeyInput('');
    onClose();
  };

  const fieldClasses =
    'mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goals-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-carbon-700 p-5 sm:p-6">
          <div>
            <h2 id="goals-modal-title" className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">
              Your Weight &amp; Daily Goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
              Update your current weight and goal to calculate your daily calories
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goals settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 dark:text-[#9BA1A6] hover:bg-slate-100 dark:hover:bg-carbon-800 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Current Weight & Goal Weight right at the top */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-current-weight" className="block text-xs font-medium text-slate-700 dark:text-zinc-200">
                Current Weight ({unit}) *
              </label>
              <input
                id="goal-current-weight"
                type="number"
                step="0.1"
                value={currentWeightInput}
                onChange={(e) => {
                  setCurrentWeightInput(e.target.value);
                  if (weightError) setWeightError(null);
                }}
                placeholder={unit === 'kg' ? '78.0' : '172.0'}
                className={`${fieldClasses} font-mono font-medium`}
              />
            </div>
            <div>
              <label htmlFor="goal-target-weight" className="block text-xs font-medium text-slate-700 dark:text-zinc-200">
                Goal Weight ({unit})
              </label>
              <input
                id="goal-target-weight"
                type="number"
                step="0.1"
                value={goalWeightInput}
                onChange={(e) => setGoalWeightInput(e.target.value)}
                placeholder={unit === 'kg' ? '70.0' : '155.0'}
                className={`${fieldClasses} font-mono`}
              />
            </div>
          </div>
          {weightError && (
            <p role="alert" className="-mt-3 text-xs text-rose-600 dark:text-rose-400">
              {weightError}
            </p>
          )}

          {/* Basic Body Info */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="goal-sex" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Sex
              </label>
              <select
                id="goal-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as SexType)}
                className={fieldClasses}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="goal-age" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Age
              </label>
              <input
                id="goal-age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={`${fieldClasses} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="goal-height" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Height (cm)
              </label>
              <input
                id="goal-height"
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className={`${fieldClasses} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-activity" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Activity Level
              </label>
              <select
                id="goal-activity"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className={fieldClasses}
              >
                <option value="sedentary">Mostly sitting</option>
                <option value="light">1–2 workouts / wk</option>
                <option value="moderate">3–4 workouts / wk</option>
                <option value="active">5–6 workouts / wk</option>
                <option value="very_active">Daily intense training</option>
              </select>
            </div>
            <div>
              <label htmlFor="goal-weekly-pace" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Weekly Weight Loss Pace
              </label>
              <select
                id="goal-weekly-pace"
                value={weeklyLossGoalKg}
                onChange={(e) => setWeeklyLossGoalKg(e.target.value)}
                className={fieldClasses}
              >
                <option value="0.25">0.25 kg/wk (Gentle)</option>
                <option value="0.5">0.5 kg/wk (Standard)</option>
                <option value="0.75">0.75 kg/wk (Fast)</option>
                <option value="1">1.0 kg/wk (Intense)</option>
              </select>
            </div>
          </div>

          {/* Recommended Daily Calories Strip */}
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-carbon-900 border border-slate-200 dark:border-carbon-700 px-4 py-3">
            <div className="text-xs">
              <p className="font-medium text-[#12151A] dark:text-[#F3F5F7]">
                Recommended daily calories
              </p>
              <p className="font-mono text-sm font-semibold text-volt-800 dark:text-volt-400 tabular-nums mt-0.5">
                {recommendedCals.toLocaleString()} kcal / day
              </p>
            </div>
            <button
              type="button"
              onClick={handleApplyRecommended}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap min-h-[38px]"
            >
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Use This
            </button>
          </div>

          {/* Daily Calorie & Water Target */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-calories" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Daily Calories (kcal)
              </label>
              <input
                id="goal-calories"
                type="number"
                value={calorieTarget}
                onChange={(e) => setCalorieTarget(e.target.value)}
                className={`${fieldClasses} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="goal-water" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                Daily Water (ml)
              </label>
              <input
                id="goal-water"
                type="number"
                step="100"
                value={waterTargetMl}
                onChange={(e) => setWaterTargetMl(e.target.value)}
                className={`${fieldClasses} font-mono`}
              />
            </div>
          </div>

          {/* Optional Fine-Tune Macros Disclosure */}
          <div className="border-t border-slate-100 dark:border-carbon-700 pt-3 space-y-3">
            <button
              type="button"
              onClick={() => setShowAdvancedTargets((v) => !v)}
              aria-expanded={showAdvancedTargets}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7] py-1"
            >
              <span>Customize protein, carbs &amp; fat ({proteinTargetG}g / {carbsTargetG}g / {fatTargetG}g)</span>
              {showAdvancedTargets ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showAdvancedTargets && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="goal-protein" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Protein (g)
                  </label>
                  <input
                    id="goal-protein"
                    type="number"
                    value={proteinTargetG}
                    onChange={(e) => setProteinTargetG(e.target.value)}
                    className={`${fieldClasses} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="goal-carbs" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Carbs (g)
                  </label>
                  <input
                    id="goal-carbs"
                    type="number"
                    value={carbsTargetG}
                    onChange={(e) => setCarbsTargetG(e.target.value)}
                    className={`${fieldClasses} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="goal-fat" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Fat (g)
                  </label>
                  <input
                    id="goal-fat"
                    type="number"
                    value={fatTargetG}
                    onChange={(e) => setFatTargetG(e.target.value)}
                    className={`${fieldClasses} font-mono`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Theme Switcher */}
          {onSetTheme && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-carbon-700 pt-3">
              <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">Theme</span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-1">
                <button
                  type="button"
                  onClick={() => onSetTheme('dark')}
                  aria-pressed={theme === 'dark'}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-white dark:bg-carbon-800 text-slate-900 dark:text-volt-400 shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Dark
                </button>
                <button
                  type="button"
                  onClick={() => onSetTheme('light')}
                  aria-pressed={theme === 'light'}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    theme === 'light'
                      ? 'bg-white dark:bg-carbon-800 text-slate-900 dark:text-[#F3F5F7] shadow-xs'
                      : 'text-slate-600 dark:text-[#9BA1A6]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  Light
                </button>
              </div>
            </div>
          )}

          {/* Save / Cancel */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-carbon-700">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-carbon-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-carbon-950 min-h-[44px]"
            >
              Save Goals
            </button>
          </div>
        </form>

        {/* Quiet Collapsible Cloud Sync Key */}
        {profileId && onSwitchProfileId && (
          <div className="border-t border-slate-200 dark:border-carbon-700 bg-slate-50/70 dark:bg-carbon-900 px-5 sm:px-6 py-4">
            <button
              type="button"
              onClick={() => setShowSyncSection((v) => !v)}
              aria-expanded={showSyncSection}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-700 dark:text-zinc-300"
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5 text-volt-700 dark:text-volt-400" aria-hidden="true" />
                Sync data to another phone or laptop
              </span>
              {showSyncSection ? (
                <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
              )}
            </button>

            {showSyncSection && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
                  Your logs save to the cloud automatically. Copy this key to open your data on another device.
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3 py-2 font-mono text-xs text-slate-800 dark:text-[#F3F5F7] select-all">
                    {profileId}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopySyncKey}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3 py-2 text-xs font-medium text-slate-800 dark:text-[#F3F5F7] hover:bg-slate-100 dark:hover:bg-carbon-800 min-h-[38px] whitespace-nowrap"
                  >
                    {copiedKey ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-volt-700 dark:text-volt-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="sync-key-input" className="sr-only">
                    Load another device Sync Key
                  </label>
                  <input
                    id="sync-key-input"
                    type="text"
                    value={syncKeyInput}
                    onChange={(e) => {
                      setSyncKeyInput(e.target.value);
                      if (syncKeyError) setSyncKeyError(null);
                    }}
                    placeholder="Paste key from another device..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3 py-2 font-mono text-xs text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 min-h-[38px]"
                  />
                  <button
                    type="button"
                    onClick={handleLoadSyncKey}
                    className="rounded-xl bg-slate-900 dark:bg-zinc-100 px-3.5 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white min-h-[38px] whitespace-nowrap"
                  >
                    Load
                  </button>
                </div>
                {syncKeyError && (
                  <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                    {syncKeyError}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
