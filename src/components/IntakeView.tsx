import React, { useMemo, useState } from 'react';
import { Droplets, Minus, Plus, Search, Trash2 } from 'lucide-react';
import { DIET_PLANS, FOOD_CATALOG } from '../data/seedData';
import type { DietMeal, FitnessState, FoodCatalogItem, LoggedMeal, MealCategory } from '../types/fitness';
import { computeDailySummary, validateMealInput } from '../utils/fitnessMath';

interface IntakeViewProps {
  state: FitnessState;
  selectedDate: string;
  onAddMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
  onAddDietMeal: (meal: DietMeal, date: string) => void;
  onDeleteMeal: (id: string) => void;
  onAddWater: (date: string, amountMl: number) => void;
}

const MEAL_CATEGORIES: { key: MealCategory; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
];

export const IntakeView: React.FC<IntakeViewProps> = ({
  state,
  selectedDate,
  onAddMeal,
  onAddDietMeal,
  onDeleteMeal,
  onAddWater,
}) => {
  const [entryMode, setEntryMode] = useState<'search' | 'custom'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<MealCategory>('lunch');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Custom meal form state
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('1 serving');
  const [customCalories, setCustomCalories] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const { profile } = state;
  const summary = computeDailySummary(
    selectedDate,
    state.meals,
    state.waterLogs,
    state.completedWorkouts,
    profile.calorieTarget
  );

  const dayMeals = useMemo(
    () => state.meals.filter((m) => m.date === selectedDate),
    [state.meals, selectedDate]
  );

  const activeDietPlan =
    DIET_PLANS.find((p) => p.id === state.activeDietPlanId) ?? DIET_PLANS[0];

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FOOD_CATALOG;
    return FOOD_CATALOG.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const showBriefFeedback = (msg: string) => {
    setFeedbackMessage(msg);
    window.setTimeout(() => setFeedbackMessage(null), 2600);
  };

  const handleQuickAddFood = (item: FoodCatalogItem) => {
    onAddMeal({
      date: selectedDate,
      category: selectedCategory,
      name: item.name,
      servingLabel:
        servingMultiplier === 1
          ? item.servingLabel
          : `${servingMultiplier}x (${item.servingLabel})`,
      servings: servingMultiplier,
      calories: Math.round(item.calories * servingMultiplier),
      proteinG: Math.round(item.proteinG * servingMultiplier),
      carbsG: Math.round(item.carbsG * servingMultiplier),
      fatG: Math.round(item.fatG * servingMultiplier),
    });
    showBriefFeedback(`Logged "${item.name}" to ${selectedCategory}.`);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateMealInput({
      name: customName,
      calories: customCalories,
      proteinG: customProtein,
      carbsG: customCarbs,
      fatG: customFat,
    });
    if (!result.valid) {
      setFormErrors(result.errors);
      return;
    }
    setFormErrors({});
    onAddMeal({
      date: selectedDate,
      category: selectedCategory,
      name: customName.trim(),
      servingLabel: customServing.trim() || '1 serving',
      servings: 1,
      calories: Math.round(Number(customCalories)),
      proteinG: Math.round(Number(customProtein || 0)),
      carbsG: Math.round(Number(customCarbs || 0)),
      fatG: Math.round(Number(customFat || 0)),
    });
    showBriefFeedback(`Logged "${customName.trim()}" to ${selectedCategory}.`);
    setCustomName('');
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
  };

  const waterPct = Math.min(100, Math.round((summary.waterMl / Math.max(1, profile.waterTargetMl)) * 100));

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-[#9BA1A6]">Nutrition &amp; Fluid Intake · {selectedDate}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Calorie &amp; Intake Tracker
          </h1>
        </div>
        {feedbackMessage && (
          <p role="status" aria-live="polite" className="text-sm font-medium text-volt-800 dark:text-volt-400">
            {feedbackMessage}
          </p>
        )}
      </div>

      {/* Daily Targets Strip + Water Intake */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-label="Daily calorie and macro totals"
          className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="font-mono text-3xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                {summary.caloriesConsumed.toLocaleString()}
              </span>
              <span className="ml-2 text-sm text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                / {profile.calorieTarget.toLocaleString()} kcal consumed
              </span>
            </div>
            <span
              className={`text-sm font-medium font-mono tabular-nums ${
                summary.caloriesRemaining < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-volt-800 dark:text-volt-400'
              }`}
            >
              {summary.caloriesRemaining >= 0
                ? `${summary.caloriesRemaining.toLocaleString()} kcal remaining`
                : `${Math.abs(summary.caloriesRemaining).toLocaleString()} kcal over`}
            </span>
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                summary.status === 'over'
                  ? 'bg-rose-600 dark:bg-rose-400'
                  : 'bg-volt-700 dark:bg-volt-400'
              }`}
              style={{ width: `${summary.calorieProgressPct}%` }}
            />
          </div>

          <div className="mt-5 grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-carbon-700">
            {[
              { label: 'Protein', current: summary.proteinG, target: profile.proteinTargetG, color: 'bg-volt-700 dark:bg-volt-400' },
              { label: 'Carbs', current: summary.carbsG, target: profile.carbsTargetG, color: 'bg-steel-700 dark:bg-steel-500' },
              { label: 'Fat', current: summary.fatG, target: profile.fatTargetG, color: 'bg-amber-600 dark:bg-gold-400' },
            ].map((m) => {
              const pct = Math.min(100, Math.round((m.current / Math.max(1, m.target)) * 100));
              return (
                <div key={m.label}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 text-xs">
                    <span className="text-slate-600 dark:text-[#9BA1A6]">{m.label}</span>
                    <span className="font-mono font-medium text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                      {m.current}/{m.target}g
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
                    <div className={`h-full rounded-full ${m.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hydration Tracker */}
        <section
          aria-label="Water intake tracker"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-steel-700 dark:text-steel-400" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Hydration Intake</h2>
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                {summary.waterMl.toLocaleString()} ml
                <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-[#9BA1A6]">
                  / {profile.waterTargetMl.toLocaleString()} ml
                </span>
              </p>
            </div>
            <span className="font-mono text-sm font-medium text-steel-700 dark:text-steel-400 tabular-nums">
              {waterPct}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-carbon-800">
            <div
              className="h-full rounded-full bg-steel-700 dark:bg-steel-400 transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAddWater(selectedDate, -250)}
              aria-label="Subtract 250 ml water"
              disabled={summary.waterMl <= 0}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-carbon-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800 disabled:opacity-40 min-h-[44px] min-w-[44px]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onAddWater(selectedDate, 250)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap min-h-[44px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => onAddWater(selectedDate, 500)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap min-h-[44px]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              +500 ml
            </button>
          </div>
        </section>
      </div>

      {/* Main 2-Column Workspace: Add Food + Meal Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Log Food Panel (5 cols) */}
        <section
          aria-label="Add food to daily intake"
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Log Food</h2>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-1">
              <button
                type="button"
                onClick={() => setEntryMode('search')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  entryMode === 'search'
                    ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                Food Library
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('custom')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  entryMode === 'custom'
                    ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                    : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                }`}
              >
                Custom Entry
              </button>
            </div>
          </div>

          {/* Meal Slot Selector */}
          <div>
            <label htmlFor="meal-slot-select" className="block text-xs font-medium text-slate-600 dark:text-zinc-300">
              Meal slot
            </label>
            <div id="meal-slot-select" className="mt-1.5 grid grid-cols-4 gap-1.5">
              {MEAL_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  aria-pressed={selectedCategory === cat.key}
                  className={`rounded-lg py-2 text-xs font-medium transition-colors min-h-[40px] whitespace-nowrap ${
                    selectedCategory === cat.key
                      ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                      : 'border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-carbon-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {entryMode === 'search' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#9BA1A6]"
                    aria-hidden="true"
                  />
                  <label htmlFor="food-search-input" className="sr-only">
                    Search food database
                  </label>
                  <input
                    id="food-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search chicken, salmon, oats, yogurt..."
                    className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 py-2.5 pl-9 pr-3 text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:bg-white dark:focus:bg-carbon-900 focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#9BA1A6]">
                <span>Serving multiplier</span>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-0.5">
                  {[0.5, 1, 1.5, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setServingMultiplier(mult)}
                      className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors ${
                        servingMultiplier === mult
                          ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7] shadow-xs'
                          : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                      }`}
                    >
                      {mult}x
                    </button>
                  ))}
                </div>
              </div>

              {filteredCatalog.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 p-6 text-center">
                  <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">No matching foods found</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#9BA1A6]">
                    Switch to Custom Entry to log any meal or packaged nutrition label.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomName(searchQuery);
                      setEntryMode('custom');
                    }}
                    className="mt-3 rounded-lg bg-slate-900 dark:bg-zinc-100 px-3.5 py-2 text-xs font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white"
                  >
                    Create Custom Entry
                  </button>
                </div>
              ) : (
                <ul className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-carbon-700 pr-1">
                  {filteredCatalog.map((item) => {
                    const scaledCal = Math.round(item.calories * servingMultiplier);
                    const scaledPro = Math.round(item.proteinG * servingMultiplier);
                    return (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{item.name}</p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                            {scaledCal} kcal · P {scaledPro}g · {item.servingLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAddFood(item)}
                          aria-label={`Log ${item.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:border-volt-700 dark:hover:border-volt-400 hover:text-volt-800 dark:hover:text-volt-400 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <form onSubmit={handleCustomSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="custom-food-name" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Food or meal name *
                </label>
                <input
                  id="custom-food-name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Grilled Chicken Salad"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                />
                {formErrors.name && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-calories" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Calories (kcal) *
                  </label>
                  <input
                    id="custom-calories"
                    type="number"
                    inputMode="numeric"
                    value={customCalories}
                    onChange={(e) => setCustomCalories(e.target.value)}
                    placeholder="420"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                  {formErrors.calories && (
                    <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {formErrors.calories}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="custom-serving" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Serving size
                  </label>
                  <input
                    id="custom-serving"
                    type="text"
                    value={customServing}
                    onChange={(e) => setCustomServing(e.target.value)}
                    placeholder="1 bowl"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="custom-protein" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Protein (g)
                  </label>
                  <input
                    id="custom-protein"
                    type="number"
                    inputMode="numeric"
                    value={customProtein}
                    onChange={(e) => setCustomProtein(e.target.value)}
                    placeholder="40"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                  {formErrors.proteinG && (
                    <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {formErrors.proteinG}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="custom-carbs" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Carbs (g)
                  </label>
                  <input
                    id="custom-carbs"
                    type="number"
                    inputMode="numeric"
                    value={customCarbs}
                    onChange={(e) => setCustomCarbs(e.target.value)}
                    placeholder="24"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                  {formErrors.carbsG && (
                    <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {formErrors.carbsG}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="custom-fat" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Fat (g)
                  </label>
                  <input
                    id="custom-fat"
                    type="number"
                    inputMode="numeric"
                    value={customFat}
                    onChange={(e) => setCustomFat(e.target.value)}
                    placeholder="12"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                  {formErrors.fatG && (
                    <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                      {formErrors.fatG}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 py-3 text-sm font-semibold text-white dark:text-carbon-950 transition-colors min-h-[44px]"
              >
                Save to {MEAL_CATEGORIES.find((c) => c.key === selectedCategory)?.label}
              </button>
            </form>
          )}
        </section>

        {/* Right: Daily Food Ledger + Quick-Add from Diet Plan (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-label="Logged meals by category"
            className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-carbon-700 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">Daily Food Log</h2>
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                  {dayMeals.length} entries logged for {selectedDate}
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                {summary.caloriesConsumed.toLocaleString()} kcal
              </span>
            </div>

            {MEAL_CATEGORIES.map((cat) => {
              const items = dayMeals.filter((m) => m.category === cat.key);
              const catCalories = items.reduce((acc, i) => acc + i.calories, 0);
              return (
                <div key={cat.key} className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7]">{cat.label}</h3>
                    <span className="font-mono text-xs text-slate-500 dark:text-[#9BA1A6] tabular-nums">
                      {catCalories} kcal
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-zinc-500 pb-2 border-b border-slate-100 dark:border-carbon-700">
                      Nothing logged for {cat.label.toLowerCase()}.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-carbon-700 border-b border-slate-100 dark:border-carbon-700 pb-2">
                      {items.map((meal) => (
                        <li
                          key={meal.id}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{meal.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6]">
                              <span>{meal.servingLabel}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span>{meal.loggedAt}</span>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                              {meal.calories} kcal
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteMeal(meal.id)}
                              aria-label={`Delete '${meal.name}'`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </section>

          {/* One-Tap Meals from Active Diet Plan */}
          <section
            aria-label="Quick add from active diet plan"
            className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6"
          >
            <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-100 dark:border-carbon-700">
              <div>
                <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                  Quick-Log from {activeDietPlan.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                  Add planned weight-loss meals to {selectedDate} in one tap
                </p>
              </div>
            </div>
            <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
              {activeDietPlan.meals.map((dm) => (
                <li key={dm.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{dm.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                      <span className="capitalize font-sans">{dm.category}</span> · {dm.calories} kcal · P {dm.proteinG}g / C {dm.carbsG}g / F {dm.fatG}g
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddDietMeal(dm, selectedDate);
                      showBriefFeedback(`Logged "${dm.name}" from your diet plan.`);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-800 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-200 dark:hover:bg-carbon-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Log Meal
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};
