import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBMI,
  calculateBMR,
  calculateRecommendedCalorieTarget,
  calculateTDEE,
  computeDailySummary,
  computeSessionVolumeKg,
  computeWeightAnalytics,
  kgToLbs,
  lbsToKg,
  validateMealInput,
  validateWeightInput,
} from './fitnessMath';

test('kgToLbs and lbsToKg convert accurately', () => {
  assert.equal(kgToLbs(80), 176.4);
  assert.equal(lbsToKg(176.4), 80);
});

test('calculateBMR and calculateTDEE compute Mifflin-St Jeor accurately', () => {
  const bmrMale = calculateBMR(80, 178, 30, 'male');
  assert.equal(bmrMale, 1768);
  const tdee = calculateTDEE(80, 178, 30, 'male', 'moderate');
  assert.equal(tdee, Math.round(1768 * 1.55));
});

test('calculateRecommendedCalorieTarget respects safe deficit floor', () => {
  assert.equal(calculateRecommendedCalorieTarget(2400, 0.5, 'male'), 1850);
  assert.equal(calculateRecommendedCalorieTarget(1600, 1.0, 'male'), 1500);
  assert.equal(calculateRecommendedCalorieTarget(1500, 1.0, 'female'), 1200);
});

test('calculateBMI returns accurate value and category', () => {
  assert.deepEqual(calculateBMI(72, 175), { bmi: 23.5, category: 'Healthy' });
  assert.deepEqual(calculateBMI(85, 175), { bmi: 27.8, category: 'Overweight' });
  assert.deepEqual(calculateBMI(52, 175), { bmi: 17, category: 'Underweight' });
});

test('computeDailySummary aggregates calories, macros, water, and workout burn', () => {
  const summary = computeDailySummary(
    '2026-11-29',
    [
      {
        id: 'm1',
        date: '2026-11-29',
        category: 'breakfast',
        name: 'Oats & Whey',
        servingLabel: '1 bowl',
        servings: 1,
        calories: 420,
        proteinG: 34,
        carbsG: 48,
        fatG: 9,
        loggedAt: '08:00',
      },
      {
        id: 'm2',
        date: '2026-11-29',
        category: 'lunch',
        name: 'Chicken Quinoa',
        servingLabel: '1 bowl',
        servings: 1,
        calories: 580,
        proteinG: 48,
        carbsG: 52,
        fatG: 16,
        loggedAt: '13:00',
      },
      {
        id: 'm3',
        date: '2026-11-28',
        category: 'dinner',
        name: 'Yesterday meal',
        servingLabel: '1 plate',
        servings: 1,
        calories: 700,
        proteinG: 40,
        carbsG: 60,
        fatG: 20,
        loggedAt: '19:30',
      },
    ],
    [
      { id: 'w1', date: '2026-11-29', amountMl: 500, loggedAt: '08:30' },
      { id: 'w2', date: '2026-11-29', amountMl: 250, loggedAt: '10:15' },
    ],
    [
      {
        id: 'cw1',
        date: '2026-11-29',
        routineId: 'adv-hiit-1',
        title: 'Tabata Inferno',
        category: 'hiit',
        difficulty: 'advanced',
        durationMin: 32,
        caloriesBurned: 420,
        includedWarmup: true,
        completedAt: '07:15',
      },
    ],
    1800
  );

  assert.equal(summary.caloriesConsumed, 1000);
  assert.equal(summary.caloriesBurned, 420);
  assert.equal(summary.netCalories, 580);
  assert.equal(summary.caloriesRemaining, 1220);
  assert.equal(summary.proteinG, 82);
  assert.equal(summary.carbsG, 100);
  assert.equal(summary.fatG, 25);
  assert.equal(summary.waterMl, 750);
  assert.equal(summary.status, 'under');
});

test('computeWeightAnalytics calculates progress, pace, and ETA', () => {
  const analytics = computeWeightAnalytics(
    [
      { id: '1', date: '2026-11-15', weightKg: 82.0 },
      { id: '2', date: '2026-11-22', weightKg: 81.0 },
      { id: '3', date: '2026-11-29', weightKg: 80.0 },
    ],
    82.0,
    74.0
  );

  assert.equal(analytics.currentKg, 80.0);
  assert.equal(analytics.totalChangeKg, -2.0);
  assert.equal(analytics.remainingToGoalKg, 6.0);
  assert.equal(analytics.progressPct, 25);
  assert.equal(analytics.weeklyPaceKg, -1.0);
  assert.equal(analytics.estimatedWeeksToGoal, 6);
});

test('validateMealInput rejects empty and negative values and accepts valid meals', () => {
  const bad = validateMealInput({ name: '', calories: '-50', proteinG: '20', carbsG: '10', fatG: '5' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.calories);

  const ok = validateMealInput({ name: 'Salmon Bowl', calories: '520', proteinG: '42', carbsG: '40', fatG: '18' });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});
});

test('validateWeightInput enforces realistic ranges per unit', () => {
  const badKg = validateWeightInput({ date: '2026-11-29', weight: '10', unit: 'kg' });
  assert.equal(badKg.valid, false);
  assert.ok(badKg.errors.weight);

  const okLbs = validateWeightInput({ date: '2026-11-29', weight: '175.5', unit: 'lbs', bodyFatPct: '18.5' });
  assert.equal(okLbs.valid, true);
});

test('computeSessionVolumeKg sums only completed positive load x reps sets', () => {
  const vol = computeSessionVolumeKg({
    'ex1-s1': { completed: true, loadKg: 60, reps: 10 },
    'ex1-s2': { completed: true, loadKg: 65, reps: 8 },
    'ex1-s3': { completed: false, loadKg: 70, reps: 8 },
    'ex2-s1': { completed: true, loadKg: 0, reps: 15 },
  });
  assert.equal(vol, 1120);
});
