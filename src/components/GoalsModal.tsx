import React, { useState } from 'react';
import { Calculator, X } from 'lucide-react';
import type { ActivityLevel, SexType, UserProfile } from '../types/fitness';
import {
  calculateRecommendedCalorieTarget,
  calculateTDEE,
} from '../utils/fitnessMath';

interface GoalsModalProps {
  profile: UserProfile;
  currentWeightKg: number;
  onSave: (patch: Partial<UserProfile>) => void;
  onClose: () => void;
}

export const GoalsModal: React.FC<GoalsModalProps> = ({
  profile,
  currentWeightKg,
  onSave,
  onClose,
}) => {
  const [sex, setSex] = useState<SexType>(profile.sex);
  const [age, setAge] = useState(String(profile.age));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [goalWeightKg, setGoalWeightKg] = useState(String(profile.goalWeightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [weeklyLossGoalKg, setWeeklyLossGoalKg] = useState(String(profile.weeklyLossGoalKg));
  const [calorieTarget, setCalorieTarget] = useState(String(profile.calorieTarget));
  const [proteinTargetG, setProteinTargetG] = useState(String(profile.proteinTargetG));
  const [carbsTargetG, setCarbsTargetG] = useState(String(profile.carbsTargetG));
  const [fatTargetG, setFatTargetG] = useState(String(profile.fatTargetG));
  const [waterTargetMl, setWaterTargetMl] = useState(String(profile.waterTargetMl));

  const computedTdee = calculateTDEE(
    currentWeightKg,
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

  const handleAutoCalculate = () => {
    const cals = recommendedCals;
    // Protein ~2.0g per kg of goal weight, Fat ~27% cals, remainder carbs
    const gWeight = Number(goalWeightKg) || profile.goalWeightKg;
    const pro = Math.round(Math.max(100, Math.min(220, gWeight * 2.0)));
    const fat = Math.round((cals * 0.27) / 9);
    const carbs = Math.max(50, Math.round((cals - pro * 4 - fat * 9) / 4));
    setCalorieTarget(String(cals));
    setProteinTargetG(String(pro));
    setCarbsTargetG(String(carbs));
    setFatTargetG(String(fat));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      sex,
      age: Math.max(15, Math.min(95, Number(age) || profile.age)),
      heightCm: Math.max(120, Math.min(230, Number(heightCm) || profile.heightCm)),
      goalWeightKg: Math.max(35, Math.min(220, Number(goalWeightKg) || profile.goalWeightKg)),
      activityLevel,
      weeklyLossGoalKg: Math.max(0.1, Math.min(1.2, Number(weeklyLossGoalKg) || 0.5)),
      calorieTarget: Math.max(1200, Math.min(5000, Number(calorieTarget) || profile.calorieTarget)),
      proteinTargetG: Math.max(50, Math.min(350, Number(proteinTargetG) || profile.proteinTargetG)),
      carbsTargetG: Math.max(30, Math.min(600, Number(carbsTargetG) || profile.carbsTargetG)),
      fatTargetG: Math.max(25, Math.min(200, Number(fatTargetG) || profile.fatTargetG)),
      waterTargetMl: Math.max(1000, Math.min(6000, Number(waterTargetMl) || profile.waterTargetMl)),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goals-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h2 id="goals-modal-title" className="text-lg font-semibold text-slate-900">
              Weight-Loss Goals &amp; TDEE Targets
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Est. maintenance TDEE: <span className="font-mono font-medium text-slate-900">{computedTdee} kcal/day</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goals settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="goal-sex" className="block text-xs font-medium text-slate-700">
                Sex
              </label>
              <select
                id="goal-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as SexType)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="goal-age" className="block text-xs font-medium text-slate-700">
                Age
              </label>
              <input
                id="goal-age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="goal-height" className="block text-xs font-medium text-slate-700">
                Height (cm)
              </label>
              <input
                id="goal-height"
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-target-weight" className="block text-xs font-medium text-slate-700">
                Goal Weight (kg)
              </label>
              <input
                id="goal-target-weight"
                type="number"
                step="0.1"
                value={goalWeightKg}
                onChange={(e) => setGoalWeightKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="goal-weekly-pace" className="block text-xs font-medium text-slate-700">
                Weekly Loss Goal (kg)
              </label>
              <select
                id="goal-weekly-pace"
                value={weeklyLossGoalKg}
                onChange={(e) => setWeeklyLossGoalKg(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
              >
                <option value="0.25">0.25 kg / wk (Mild)</option>
                <option value="0.5">0.50 kg / wk (Recommended)</option>
                <option value="0.75">0.75 kg / wk (Aggressive)</option>
                <option value="1">1.00 kg / wk (Intensive)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="goal-activity" className="block text-xs font-medium text-slate-700">
              Activity Level
            </label>
            <select
              id="goal-activity"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
            >
              <option value="sedentary">Sedentary (Desk job, little exercise)</option>
              <option value="light">Lightly active (1–2 workouts/wk)</option>
              <option value="moderate">Moderately active (3–4 workouts/wk)</option>
              <option value="active">Active (5–6 workouts/wk)</option>
              <option value="very_active">Very active (Daily intense training)</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
            <div className="text-xs">
              <p className="font-medium text-slate-900">Recommended deficit target</p>
              <p className="font-mono text-slate-600 tabular-nums mt-0.5">
                {recommendedCals.toLocaleString()} kcal / day
              </p>
            </div>
            <button
              type="button"
              onClick={handleAutoCalculate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap min-h-[38px]"
            >
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Apply Recommended
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="goal-calories" className="block text-xs font-medium text-slate-700">
                Daily Calories (kcal)
              </label>
              <input
                id="goal-calories"
                type="number"
                value={calorieTarget}
                onChange={(e) => setCalorieTarget(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="goal-water" className="block text-xs font-medium text-slate-700">
                Daily Water (ml)
              </label>
              <input
                id="goal-water"
                type="number"
                step="100"
                value={waterTargetMl}
                onChange={(e) => setWaterTargetMl(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="goal-protein" className="block text-xs font-medium text-slate-700">
                Protein (g)
              </label>
              <input
                id="goal-protein"
                type="number"
                value={proteinTargetG}
                onChange={(e) => setProteinTargetG(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="goal-carbs" className="block text-xs font-medium text-slate-700">
                Carbs (g)
              </label>
              <input
                id="goal-carbs"
                type="number"
                value={carbsTargetG}
                onChange={(e) => setCarbsTargetG(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
            <div>
              <label htmlFor="goal-fat" className="block text-xs font-medium text-slate-700">
                Fat (g)
              </label>
              <input
                id="goal-fat"
                type="number"
                value={fatTargetG}
                onChange={(e) => setFatTargetG(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-sm text-slate-900 min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-orange-700 min-h-[44px]"
            >
              Save Targets
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
