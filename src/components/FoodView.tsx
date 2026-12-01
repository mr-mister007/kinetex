import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Droplets,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { DIET_PLANS, FOOD_CATALOG } from '../data/seedData';
import type {
  DietMeal,
  DietStyle,
  FitnessState,
  FoodCatalogItem,
  FoodFilterKey,
  LoggedMeal,
  MealCategory,
} from '../types/fitness';
import { computeDailySummary, validateMealInput } from '../utils/fitnessMath';
import { filterFoodCatalog, FOOD_FILTER_OPTIONS } from '../utils/foodSearch';

interface FoodViewProps {
  state: FitnessState;
  selectedDate: string;
  onAddMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => void;
  onAddDietMeal: (meal: DietMeal, date: string) => void;
  onDeleteMeal: (id: string) => void;
  onAddWater: (date: string, amountMl: number) => void;
  onActivatePlan: (planId: string, syncTargets: boolean) => void;
  onToggleGroceryItem: (item: string) => void;
}

const MEAL_SLOTS: { key: MealCategory; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snack' },
];

const PLAN_FILTERS: { key: 'all' | DietStyle; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'indian', label: 'Indian' },
  { key: 'high-protein', label: 'High Protein' },
  { key: 'mediterranean', label: 'Mediterranean' },
  { key: 'low-carb', label: 'Low Carb' },
  { key: 'plant-based', label: 'Plant-Based' },
];

export const FoodView: React.FC<FoodViewProps> = ({
  state,
  selectedDate,
  onAddMeal,
  onAddDietMeal,
  onDeleteMeal,
  onAddWater,
  onActivatePlan,
  onToggleGroceryItem,
}) => {
  const [section, setSection] = useState<'log' | 'plans'>('log');
  const [entryMode, setEntryMode] = useState<'search' | 'custom'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FoodFilterKey>('all');
  const [selectedSlot, setSelectedSlot] = useState<MealCategory>('lunch');
  const [servingMultiplier, setServingMultiplier] = useState<number>(1);
  const [notice, setNotice] = useState<string | null>(null);

  // Diet plan sub-tab state
  const [planFilter, setPlanFilter] = useState<'all' | DietStyle>('all');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(state.activeDietPlanId);
  const [showGroceries, setShowGroceries] = useState(false);

  // Custom entry state
  const [customName, setCustomName] = useState('');
  const [customServing, setCustomServing] = useState('1 bowl');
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

  const filteredCatalog = useMemo(
    () => filterFoodCatalog(FOOD_CATALOG, searchQuery, activeFilter),
    [searchQuery, activeFilter]
  );

  const visiblePlans =
    planFilter === 'all' ? DIET_PLANS : DIET_PLANS.filter((p) => p.style === planFilter);
  const inspectedPlan =
    DIET_PLANS.find((p) => p.id === selectedPlanId) ?? visiblePlans[0] ?? DIET_PLANS[0];
  const isInspectedActive = state.activeDietPlanId === inspectedPlan.id;

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleQuickAdd = (item: FoodCatalogItem) => {
    onAddMeal({
      date: selectedDate,
      category: selectedSlot,
      name: item.name,
      servingLabel:
        servingMultiplier === 1 ? item.servingLabel : `${servingMultiplier}x (${item.servingLabel})`,
      servings: servingMultiplier,
      calories: Math.round(item.calories * servingMultiplier),
      proteinG: Math.round(item.proteinG * servingMultiplier),
      carbsG: Math.round(item.carbsG * servingMultiplier),
      fatG: Math.round(item.fatG * servingMultiplier),
    });
    showToast(`Added ${item.name} to ${selectedSlot}.`);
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
      category: selectedSlot,
      name: customName.trim(),
      servingLabel: customServing.trim() || '1 serving',
      servings: 1,
      calories: Math.round(Number(customCalories)),
      proteinG: Math.round(Number(customProtein || 0)),
      carbsG: Math.round(Number(customCarbs || 0)),
      fatG: Math.round(Number(customFat || 0)),
    });
    showToast(`Added ${customName.trim()} to ${selectedSlot}.`);
    setCustomName('');
    setCustomCalories('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
  };

  const checkedGroceriesCount = inspectedPlan.groceryList.filter(
    (g) => state.checkedGroceryItems[g]
  ).length;

  return (
    <div className="space-y-6">
      {/* Header + Simple 2-Tab Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#12151A] dark:text-[#F3F5F7]">
            Food &amp; Diet Plans
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
            {summary.caloriesConsumed.toLocaleString()} / {profile.calorieTarget.toLocaleString()} kcal today ·{' '}
            {summary.caloriesRemaining >= 0
              ? `${summary.caloriesRemaining.toLocaleString()} left`
              : `${Math.abs(summary.caloriesRemaining).toLocaleString()} over`}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div
            role="group"
            aria-label="Food view mode"
            className="flex items-center gap-1 rounded-xl bg-slate-200/70 dark:bg-carbon-850 border border-transparent dark:border-carbon-700 p-1"
          >
            <button
              type="button"
              onClick={() => setSection('log')}
              aria-pressed={section === 'log'}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                section === 'log'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950'
                  : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              Log Food
            </button>
            <button
              type="button"
              onClick={() => setSection('plans')}
              aria-pressed={section === 'plans'}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
                section === 'plans'
                  ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950'
                  : 'text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
              }`}
            >
              Diet Plans
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <p role="status" aria-live="polite" className="text-sm font-medium text-volt-800 dark:text-volt-400">
          {notice}
        </p>
      )}

      {section === 'log' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Simple Food Finder */}
          <section
            aria-label="Add food"
            className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="grid grid-cols-4 gap-1.5 flex-1">
                {MEAL_SLOTS.map((slot) => (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => setSelectedSlot(slot.key)}
                    aria-pressed={selectedSlot === slot.key}
                    className={`rounded-lg py-2 text-xs font-medium transition-colors min-h-[38px] whitespace-nowrap ${
                      selectedSlot === slot.key
                        ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                        : 'border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-slate-600 dark:text-[#9BA1A6]'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEntryMode('search')}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ${
                  entryMode === 'search'
                    ? 'border-volt-700 dark:border-volt-400 text-[#12151A] dark:text-[#F3F5F7]'
                    : 'border-transparent text-slate-500 dark:text-[#9BA1A6]'
                }`}
              >
                Indian &amp; Global Foods
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('custom')}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ml-3 ${
                  entryMode === 'custom'
                    ? 'border-volt-700 dark:border-volt-400 text-[#12151A] dark:text-[#F3F5F7]'
                    : 'border-transparent text-slate-500 dark:text-[#9BA1A6]'
                }`}
              >
                Custom Food
              </button>
            </div>

            {entryMode === 'search' ? (
              <div className="space-y-3.5">
                <div className="relative">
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
                    placeholder="Search dosa, sprouts, chicken curry, rice, roti..."
                    className="w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 py-2.5 pl-9 pr-3 text-sm text-[#12151A] dark:text-[#F3F5F7] placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-volt-700 dark:focus:border-volt-400 focus:outline-none min-h-[44px]"
                  />
                </div>

                {/* Wrapped Category Filter Buttons */}
                <div
                  role="group"
                  aria-label="Filter food library by category"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {FOOD_FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setActiveFilter(opt.key)}
                      aria-pressed={activeFilter === opt.key}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[34px] ${
                        activeFilter === opt.key
                          ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                          : 'border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 text-slate-600 dark:text-[#9BA1A6] hover:text-slate-900 dark:hover:text-[#F3F5F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
                  <span className="font-mono tabular-nums">{filteredCatalog.length} foods</span>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-carbon-900 p-0.5">
                    {[0.5, 1, 1.5, 2].map((mult) => (
                      <button
                        key={mult}
                        type="button"
                        onClick={() => setServingMultiplier(mult)}
                        className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums ${
                          servingMultiplier === mult
                            ? 'bg-white dark:bg-carbon-800 text-[#12151A] dark:text-[#F3F5F7]'
                            : 'text-slate-500 dark:text-[#9BA1A6]'
                        }`}
                      >
                        {mult}x
                      </button>
                    ))}
                  </div>
                </div>

                {filteredCatalog.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-900 p-6 text-center space-y-2">
                    <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7]">No matching foods</p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      {activeFilter !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setActiveFilter('all')}
                          className="rounded-lg border border-slate-200 dark:border-carbon-700 px-3 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7]"
                        >
                          Show All
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCustomName(searchQuery);
                          setEntryMode('custom');
                        }}
                        className="rounded-lg bg-slate-900 dark:bg-zinc-100 px-3 py-2 text-xs font-medium text-white dark:text-carbon-950"
                      >
                        Add Custom Food
                      </button>
                    </div>
                  </div>
                ) : (
                  <ul className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 dark:divide-carbon-700">
                    {filteredCatalog.map((item) => {
                      const scaledCal = Math.round(item.calories * servingMultiplier);
                      const scaledPro = Math.round(item.proteinG * servingMultiplier);
                      const scaledCarbs = Math.round(item.carbsG * servingMultiplier);
                      const scaledFat = Math.round(item.fatG * servingMultiplier);
                      return (
                        <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{item.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums">
                              {scaledCal} kcal · P {scaledPro}g · C {scaledCarbs}g · F {scaledFat}g
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">{item.servingLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(item)}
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
              <form onSubmit={handleCustomSubmit} noValidate className="space-y-3.5">
                <div>
                  <label htmlFor="custom-food-name" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Food name *
                  </label>
                  <input
                    id="custom-food-name"
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="e.g. Homemade Chicken Curry"
                    className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
                  />
                  {formErrors.name && <p role="alert" className="mt-1 text-xs text-rose-500">{formErrors.name}</p>}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="custom-calories" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Calories (kcal) *
                    </label>
                    <input
                      id="custom-calories"
                      type="number"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      placeholder="320"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
                    />
                    {formErrors.calories && <p role="alert" className="mt-1 text-xs text-rose-500">{formErrors.calories}</p>}
                  </div>
                  <div>
                    <label htmlFor="custom-serving" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Portion
                    </label>
                    <input
                      id="custom-serving"
                      type="text"
                      value={customServing}
                      onChange={(e) => setCustomServing(e.target.value)}
                      placeholder="1 bowl"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2.5 text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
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
                      value={customProtein}
                      onChange={(e) => setCustomProtein(e.target.value)}
                      placeholder="25"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-carbs" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Carbs (g)
                    </label>
                    <input
                      id="custom-carbs"
                      type="number"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      placeholder="30"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="custom-fat" className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                      Fat (g)
                    </label>
                    <input
                      id="custom-fat"
                      type="number"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      placeholder="10"
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3 py-2.5 font-mono text-sm text-[#12151A] dark:text-[#F3F5F7] min-h-[44px]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 py-3 text-sm font-semibold text-white dark:text-carbon-950 transition-colors min-h-[44px]"
                >
                  Save to {MEAL_SLOTS.find((s) => s.key === selectedSlot)?.label}
                </button>
              </form>
            )}
          </section>

          {/* Right: Today's Food Log + Quick Water */}
          <div className="lg:col-span-6 space-y-5">
            <section
              aria-label="Today's logged food"
              className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-carbon-700 pb-3.5">
                <div>
                  <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">Today&apos;s Log</h2>
                  <p className="text-xs text-slate-500 dark:text-[#9BA1A6] font-mono tabular-nums mt-0.5">
                    P {summary.proteinG}/{profile.proteinTargetG}g · C {summary.carbsG}/{profile.carbsTargetG}g · F {summary.fatG}/{profile.fatTargetG}g
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                  {summary.caloriesConsumed} kcal
                </span>
              </div>

              {dayMeals.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 dark:text-[#9BA1A6]">
                  Tap <span className="font-medium text-[#12151A] dark:text-[#F3F5F7]">+ Add</span> next to any meal on the left to log your food.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-carbon-700">
                  {dayMeals.map((meal) => (
                    <li key={meal.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] truncate">{meal.name}</p>
                        <p className="text-xs text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                          <span className="capitalize">{meal.category}</span> · {meal.servingLabel} ·{' '}
                          <span className="font-mono">P {meal.proteinG}g · C {meal.carbsG}g · F {meal.fatG}g</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7] tabular-nums">
                          {meal.calories}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteMeal(meal.id)}
                          aria-label={`Delete '${meal.name}'`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 dark:text-zinc-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Simple Water Row */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-carbon-700">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-[#9BA1A6]">
                  <Droplets className="h-4 w-4 text-steel-700 dark:text-steel-400" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {summary.waterMl.toLocaleString()} / {profile.waterTargetMl.toLocaleString()} ml water
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAddWater(selectedDate, 250)}
                    className="rounded-lg border border-slate-200 dark:border-carbon-700 px-2.5 py-1.5 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 min-h-[36px]"
                  >
                    +250 ml
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddWater(selectedDate, 500)}
                    className="rounded-lg border border-slate-200 dark:border-carbon-700 px-2.5 py-1.5 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 min-h-[36px]"
                  >
                    +500 ml
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* Diet Plans Sub-Tab */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {PLAN_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setPlanFilter(f.key);
                  const first =
                    f.key === 'all' ? DIET_PLANS[0] : DIET_PLANS.find((p) => p.style === f.key);
                  if (first) setSelectedPlanId(first.id);
                }}
                aria-pressed={planFilter === f.key}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  planFilter === f.key
                    ? 'bg-slate-900 text-white dark:bg-volt-400 dark:text-carbon-950 font-semibold'
                    : 'border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 text-slate-600 dark:text-[#9BA1A6]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visiblePlans.map((plan) => {
              const isSelected = inspectedPlan.id === plan.id;
              const isActive = state.activeDietPlanId === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id)}
                  aria-pressed={isSelected}
                  className={`text-left rounded-2xl border p-5 bg-white dark:bg-carbon-850 transition-colors space-y-2 ${
                    isSelected
                      ? 'border-volt-700 dark:border-volt-400 ring-1 ring-volt-700 dark:ring-volt-400'
                      : 'border-slate-200 dark:border-carbon-700 hover:border-slate-300 dark:hover:border-carbon-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9BA1A6]">
                    <span className="capitalize">{plan.style.replace('-', ' ')}</span>
                    {isActive && (
                      <span className="font-semibold text-volt-800 dark:text-volt-400">Active</span>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-[#12151A] dark:text-[#F3F5F7]">{plan.name}</h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{plan.tagline}</p>
                  <p className="pt-2 border-t border-slate-100 dark:border-carbon-700 font-mono text-xs text-slate-600 dark:text-[#9BA1A6] tabular-nums">
                    {plan.dailyCalories} kcal · P {plan.proteinG}g · C {plan.carbsG}g · F {plan.fatG}g
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Plan Meals + Collapsible Grocery List */}
          <section className="rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-carbon-700 pb-4">
              <div>
                <h2 className="text-xl font-semibold text-[#12151A] dark:text-[#F3F5F7]">{inspectedPlan.name}</h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-[#9BA1A6] mt-0.5">
                  {inspectedPlan.dailyCalories} kcal/day · P {inspectedPlan.proteinG}g · C {inspectedPlan.carbsG}g · F {inspectedPlan.fatG}g
                </p>
              </div>
              {isInspectedActive ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-volt-50 dark:bg-volt-400/12 border border-volt-200 dark:border-volt-400/35 px-4 py-2 text-xs font-semibold text-volt-800 dark:text-volt-400 self-start sm:self-auto">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Active Plan
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onActivatePlan(inspectedPlan.id, true);
                    showToast(`Activated "${inspectedPlan.name}" and updated your calorie targets.`);
                  }}
                  className="rounded-xl bg-volt-800 hover:bg-volt-700 dark:bg-volt-400 dark:hover:bg-volt-300 px-4 py-2.5 text-xs font-semibold text-white dark:text-carbon-950 transition-colors whitespace-nowrap min-h-[42px] self-start sm:self-auto"
                >
                  Use This Plan
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-carbon-700">
              {inspectedPlan.meals.map((meal) => (
                <div key={meal.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">
                      <span className="capitalize font-medium text-slate-700 dark:text-zinc-200">{meal.category}</span> ·{' '}
                      <span className="font-mono">{meal.calories} kcal</span> (P {meal.proteinG}g / C {meal.carbsG}g / F {meal.fatG}g)
                    </p>
                    <h3 className="text-sm font-semibold text-[#12151A] dark:text-[#F3F5F7]">{meal.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-[#9BA1A6]">{meal.ingredients.join(', ')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddDietMeal(meal, selectedDate);
                      showToast(`Logged "${meal.name}" to today.`);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:border-volt-700 dark:hover:border-volt-400 hover:text-volt-800 dark:hover:text-volt-400 whitespace-nowrap shrink-0 min-h-[40px] self-start sm:self-center"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Log Meal
                  </button>
                </div>
              ))}
            </div>

            {/* Collapsible Grocery Checklist */}
            <div className="pt-3 border-t border-slate-100 dark:border-carbon-700">
              <button
                type="button"
                onClick={() => setShowGroceries((v) => !v)}
                aria-expanded={showGroceries}
                className="flex w-full items-center justify-between text-xs font-semibold text-[#12151A] dark:text-[#F3F5F7] py-1"
              >
                <span>
                  Weekly Grocery List ({checkedGroceriesCount}/{inspectedPlan.groceryList.length})
                </span>
                {showGroceries ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                )}
              </button>
              {showGroceries && (
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {inspectedPlan.groceryList.map((item) => {
                    const checked = !!state.checkedGroceryItems[item];
                    return (
                      <li key={item}>
                        <button
                          type="button"
                          onClick={() => onToggleGroceryItem(item)}
                          aria-pressed={checked}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-carbon-900 min-h-[40px]"
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-volt-700 dark:text-volt-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />
                          )}
                          <span className={checked ? 'line-through text-slate-400 dark:text-zinc-500' : 'text-slate-700 dark:text-zinc-200'}>
                            {item}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
