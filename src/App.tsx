import React, { useState } from 'react';
import {
  Dumbbell,
  LayoutDashboard,
  Plus,
  Salad,
  Scale,
  Utensils,
} from 'lucide-react';
import { DietPlansView } from './components/DietPlansView';
import { GoalsModal } from './components/GoalsModal';
import { IntakeView } from './components/IntakeView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OverviewView } from './components/OverviewView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { WeightView } from './components/WeightView';
import { WorkoutPlayerModal } from './components/WorkoutPlayerModal';
import { WorkoutsView } from './components/WorkoutsView';
import { useFitnessStore } from './hooks/useFitnessStore';
import type { NavTab, WorkoutRoutine } from './types/fitness';
import { computeWeightAnalytics, getLocalDateString } from './utils/fitnessMath';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'intake', label: 'Intake', shortLabel: 'Intake', icon: Utensils },
  { id: 'weight', label: 'Weight', shortLabel: 'Weight', icon: Scale },
  { id: 'diet', label: 'Diet Plans', shortLabel: 'Diet', icon: Salad },
  { id: 'workouts', label: 'Workouts', shortLabel: 'Workouts', icon: Dumbbell },
];

export default function App() {
  const {
    profileId,
    switchProfileId,
    state,
    loading,
    profileCompleted,
    addMeal,
    addDietMealToDate,
    deleteMeal,
    addWater,
    logWeight,
    deleteWeight,
    activateDietPlan,
    toggleGroceryItem,
    setActiveWorkoutPlan,
    togglePlanDay,
    logCompletedWorkout,
    deleteCompletedWorkout,
    updateProfile,
  } = useFitnessStore();

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString());
  const [activeSession, setActiveSession] = useState<{
    routine: WorkoutRoutine;
    includeWarmup: boolean;
  } | null>(null);
  const [showGoalsModal, setShowGoalsModal] = useState(false);

  const weightStats = computeWeightAnalytics(
    state.weights,
    state.profile.startWeightKg,
    state.profile.goalWeightKg
  );

  const handleStartWorkout = (routine: WorkoutRoutine, includeWarmup = true) => {
    setActiveSession({ routine, includeWarmup });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 flex flex-col">
      {/* Top Bar: 3-Zone Contract on Desktop, Compact 56px Header on Mobile */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 rounded-md"
          >
            Kinetix
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-slate-950'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-orange-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action (+ PWA Install when browser triggers beforeinstallprompt / iOS) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={() => setActiveTab('intake')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log Meal
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 md:pb-14">
        {loading ? (
          <div className="py-20 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">Connecting to your fitness database...</p>
            <p className="text-xs text-slate-500">Syncing profile, intake, weight logs, and gym sessions</p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                state={state}
                selectedDate={selectedDate}
                profileCompleted={profileCompleted}
                onSelectDate={setSelectedDate}
                onNavigate={setActiveTab}
                onAddWater={addWater}
                onStartWorkout={handleStartWorkout}
                onOpenGoalsModal={() => setShowGoalsModal(true)}
              />
            )}

            {activeTab === 'intake' && (
              <IntakeView
                state={state}
                selectedDate={selectedDate}
                onAddMeal={addMeal}
                onAddDietMeal={addDietMealToDate}
                onDeleteMeal={deleteMeal}
                onAddWater={addWater}
              />
            )}

            {activeTab === 'weight' && (
              <WeightView
                state={state}
                onLogWeight={logWeight}
                onDeleteWeight={deleteWeight}
                onChangeUnit={(unit) => updateProfile({ unit })}
              />
            )}

            {activeTab === 'diet' && (
              <DietPlansView
                state={state}
                selectedDate={selectedDate}
                onActivatePlan={activateDietPlan}
                onLogDietMeal={addDietMealToDate}
                onToggleGroceryItem={toggleGroceryItem}
              />
            )}

            {activeTab === 'workouts' && (
              <WorkoutsView
                state={state}
                onStartWorkout={handleStartWorkout}
                onSelectPlan={setActiveWorkoutPlan}
                onTogglePlanDay={togglePlanDay}
                onDeleteCompletedWorkout={deleteCompletedWorkout}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-8 py-4 text-xs text-slate-500">
          <span>Kinetix · Cloud-Synced Fitness &amp; Gym PWA</span>
          <button
            type="button"
            onClick={() => setShowGoalsModal(true)}
            className="font-medium text-slate-600 hover:text-slate-900"
          >
            Calorie Targets &amp; Device Sync Key
          </button>
        </div>
      </footer>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe"
      >
        <div className="grid h-full grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  isActive ? 'text-orange-600' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="mt-0.5 text-[10px] font-medium tracking-tight">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & PWA Offline Indicator */}
      {activeSession && (
        <WorkoutPlayerModal
          routine={activeSession.routine}
          initialIncludeWarmup={activeSession.includeWarmup}
          selectedDate={selectedDate}
          unit={state.profile.unit}
          onClose={() => setActiveSession(null)}
          onComplete={logCompletedWorkout}
        />
      )}

      {showGoalsModal && (
        <GoalsModal
          profile={state.profile}
          currentWeightKg={weightStats.currentKg}
          profileId={profileId}
          onSwitchProfileId={switchProfileId}
          onSave={updateProfile}
          onClose={() => setShowGoalsModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
