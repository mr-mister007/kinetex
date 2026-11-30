import React, { useState } from 'react';
import { Check, CheckSquare, Plus, Square } from 'lucide-react';
import { DIET_PLANS } from '../data/seedData';
import type { DietMeal, DietStyle, FitnessState } from '../types/fitness';
import { SafeImage } from './SafeImage';

interface DietPlansViewProps {
  state: FitnessState;
  selectedDate: string;
  onActivatePlan: (planId: string, syncTargets: boolean) => void;
  onLogDietMeal: (meal: DietMeal, date: string) => void;
  onToggleGroceryItem: (item: string) => void;
}

const STYLE_FILTERS: { key: 'all' | DietStyle; label: string }[] = [
  { key: 'all', label: 'All Plans' },
  { key: 'high-protein', label: 'High Protein' },
  { key: 'mediterranean', label: 'Mediterranean' },
  { key: 'low-carb', label: 'Low Carb' },
  { key: 'plant-based', label: 'Plant-Based' },
];

export const DietPlansView: React.FC<DietPlansViewProps> = ({
  state,
  selectedDate,
  onActivatePlan,
  onLogDietMeal,
  onToggleGroceryItem,
}) => {
  const [styleFilter, setStyleFilter] = useState<'all' | DietStyle>('all');
  const [inspectPlanId, setInspectPlanId] = useState<string>(state.activeDietPlanId);
  const [notice, setNotice] = useState<string | null>(null);

  const visiblePlans =
    styleFilter === 'all'
      ? DIET_PLANS
      : DIET_PLANS.filter((p) => p.style === styleFilter);

  const inspectedPlan =
    DIET_PLANS.find((p) => p.id === inspectPlanId) ??
    visiblePlans[0] ??
    DIET_PLANS[0];

  const isInspectedActive = state.activeDietPlanId === inspectedPlan.id;

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2800);
  };

  const checkedCount = inspectedPlan.groceryList.filter(
    (item) => state.checkedGroceryItems[item]
  ).length;

  return (
    <div className="space-y-8">
      {/* Header & Style Filter */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">Structured Weight-Loss Nutrition</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Diet Plans
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {notice && (
            <p role="status" aria-live="polite" className="text-sm font-medium text-volt-800 dark:text-volt-400">
              {notice}
            </p>
          )}
          <div
            role="group"
            aria-label="Filter diet plans by style"
            className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
          >
            {STYLE_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStyleFilter(f.key);
                  const nextMatch =
                    f.key === 'all'
                      ? DIET_PLANS[0]
                      : DIET_PLANS.find((p) => p.style === f.key);
                  if (nextMatch) setInspectPlanId(nextMatch.id);
                }}
                aria-pressed={styleFilter === f.key}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  styleFilter === f.key
                    ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Plan Selector Grid */}
      <section aria-label="Available weight-loss diet plans" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {visiblePlans.map((plan) => {
          const isActive = state.activeDietPlanId === plan.id;
          const isSelected = inspectedPlan.id === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setInspectPlanId(plan.id)}
              aria-pressed={isSelected}
              className={`text-left rounded-2xl border bg-white dark:bg-carbon-850 overflow-hidden transition-colors flex flex-col justify-between ${
                isSelected
                  ? 'border-volt-700 dark:border-volt-400 ring-1 ring-volt-700 dark:ring-volt-400'
                  : 'border-slate-200 dark:border-carbon-700 hover:border-slate-300 dark:hover:border-carbon-600'
              }`}
            >
              {plan.imageUrl ? (
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-carbon-900">
                  <SafeImage
                    src={plan.imageUrl}
                    alt={`${plan.name} featured meal`}
                    fallbackLabel={plan.name}
                    fallbackType="diet"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="px-5 pt-5 pb-2 border-b border-slate-100 dark:border-carbon-700 bg-slate-50/70 dark:bg-carbon-900">
                  <p className="font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                    {plan.dailyCalories}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500 dark:text-[#9BA1A6]">kcal / day</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                    P {plan.proteinG}g · C {plan.carbsG}g · F {plan.fatG}g
                  </p>
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#9BA1A6]">
                    <span className="capitalize">{plan.style.replace('-', ' ')}</span>
                    {isActive && (
                      <span className="font-semibold text-volt-800 dark:text-volt-400">Active plan</span>
                    )}
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">{plan.name}</h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{plan.tagline}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-carbon-700 font-mono text-xs text-slate-600 dark:text-[#9BA1A6] tabular-nums">
                  {plan.dailyCalories} kcal · P {plan.proteinG}g / C {plan.carbsG}g / F {plan.fatG}g
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Plan Full Breakdown + Grocery Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Meal Blueprint (8 cols) */}
        <section
          aria-label={`${inspectedPlan.name} daily meal schedule`}
          className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 sm:p-7 space-y-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 dark:border-carbon-700 pb-5">
            <div className="space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
                {inspectedPlan.bestFor} · {inspectedPlan.dailyCalories} kcal / day
              </p>
              <h2 className="text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">{inspectedPlan.name}</h2>
              <p className="text-sm text-slate-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
                {inspectedPlan.description}
              </p>
            </div>

            <div className="shrink-0">
              {isInspectedActive ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-volt-50 dark:bg-volt-400/12 border border-volt-200 dark:border-volt-400/35 px-4 py-2.5 text-sm font-medium text-volt-800 dark:text-volt-400 whitespace-nowrap min-h-[44px]">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Active Plan
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onActivatePlan(inspectedPlan.id, true);
                    notify(`Activated "${inspectedPlan.name}" and synced your daily calorie & macro targets.`);
                  }}
                  className="inline-flex items-center justify-center rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-5 py-2.5 text-sm font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap min-h-[44px]"
                >
                  Activate Plan &amp; Sync Targets
                </button>
              )}
            </div>
          </div>

          {/* Meals List */}
          <div className="divide-y divide-slate-100 dark:divide-carbon-700">
            {inspectedPlan.meals.map((meal) => (
              <article key={meal.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
                      <span className="capitalize font-medium text-slate-700 dark:text-zinc-200">{meal.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{meal.prepMinutes} min prep</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700 dark:text-zinc-300">
                        {meal.calories} kcal (P {meal.proteinG}g / C {meal.carbsG}g / F {meal.fatG}g)
                      </span>
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">{meal.name}</h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">{meal.notes}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onLogDietMeal(meal, selectedDate);
                      notify(`Logged "${meal.name}" to ${selectedDate}.`);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:border-volt-700 dark:hover:border-volt-400 hover:text-volt-800 dark:hover:text-volt-400 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Log to Today
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-[#9BA1A6] leading-relaxed">
                  <span className="font-medium text-slate-700 dark:text-zinc-300">Ingredients: </span>
                  {meal.ingredients.join(', ')}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Weekly Grocery Checklist (4 cols) */}
        <section
          aria-label="Weekly grocery checklist"
          className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-4"
        >
          <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-carbon-700 pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Weekly Grocery List</h2>
              <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">For {inspectedPlan.name}</p>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
              {checkedCount}/{inspectedPlan.groceryList.length}
            </span>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
            {inspectedPlan.groceryList.map((item) => {
              const checked = !!state.checkedGroceryItems[item];
              return (
                <li key={item}>
                  <button
                    type="button"
                    onClick={() => onToggleGroceryItem(item)}
                    aria-pressed={checked}
                    className="flex w-full items-center gap-3 py-3 text-left text-sm hover:text-slate-900 dark:hover:text-white transition-colors min-h-[44px]"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 text-volt-700 dark:text-volt-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Square className="h-4 w-4 text-slate-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
                    )}
                    <span
                      className={
                        checked
                          ? 'line-through text-slate-400 dark:text-zinc-500'
                          : 'text-slate-800 dark:text-zinc-200'
                      }
                    >
                      {item}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
};
