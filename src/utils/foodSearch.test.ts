import test from 'node:test';
import assert from 'node:assert/strict';
import { DIET_PLANS, FOOD_CATALOG } from '../data/seedData';
import { filterFoodCatalog } from './foodSearch';

test('FOOD_CATALOG contains comprehensive Indian staples requested by user', () => {
  const dosaMatches = filterFoodCatalog(FOOD_CATALOG, 'dosa', 'all');
  const sproutsMatches = filterFoodCatalog(FOOD_CATALOG, 'sprouts', 'all');
  const riceMatches = filterFoodCatalog(FOOD_CATALOG, 'rice', 'all');
  const chickenCurryMatches = filterFoodCatalog(FOOD_CATALOG, 'chicken curry', 'all');
  const idliMatches = filterFoodCatalog(FOOD_CATALOG, 'idli', 'all');
  const rotiMatches = filterFoodCatalog(FOOD_CATALOG, 'roti', 'all');

  assert.ok(dosaMatches.length >= 6, 'Expected multiple dosa varieties');
  assert.ok(sproutsMatches.length >= 4, 'Expected multiple sprouts options');
  assert.ok(riceMatches.length >= 8, 'Expected multiple rice dishes');
  assert.ok(chickenCurryMatches.length >= 2, 'Expected chicken curry options');
  assert.ok(idliMatches.length >= 3, 'Expected idli options');
  assert.ok(rotiMatches.length >= 5, 'Expected roti/chapati options');
});

test('filterFoodCatalog filters accurately by cuisine and sub-category chips', () => {
  const allIndian = filterFoodCatalog(FOOD_CATALOG, '', 'indian');
  const allGlobal = filterFoodCatalog(FOOD_CATALOG, '', 'global');
  const southIndian = filterFoodCatalog(FOOD_CATALOG, '', 'south-indian');
  const sproutsVeg = filterFoodCatalog(FOOD_CATALOG, '', 'sprouts-veg');
  const nonVegEgg = filterFoodCatalog(FOOD_CATALOG, '', 'non-veg-egg');

  assert.ok(allIndian.length >= 90, 'Expected at least 90 Indian foods');
  assert.ok(allGlobal.length >= 20, 'Expected global foods preserved');
  assert.equal(allIndian.length + allGlobal.length, FOOD_CATALOG.length);
  assert.ok(southIndian.some((f) => f.name.toLowerCase().includes('dosa')));
  assert.ok(sproutsVeg.some((f) => f.name.toLowerCase().includes('sprouts')));
  assert.ok(nonVegEgg.some((f) => f.name.toLowerCase().includes('chicken curry')));
});

test('filterFoodCatalog supports multi-word case-insensitive search', () => {
  const matches = filterFoodCatalog(FOOD_CATALOG, 'KERala   FISH', 'all');
  assert.ok(matches.length >= 1);
  assert.ok(matches[0].name.toLowerCase().includes('fish'));

  const combo = filterFoodCatalog(FOOD_CATALOG, 'chicken rice', 'indian');
  assert.ok(combo.some((f) => f.name.includes('Chicken Curry & Steamed Rice Combo')));
});

test('FOOD_CATALOG and DIET_PLANS have unique IDs and valid nutrition values', () => {
  const foodIds = new Set<string>();
  for (const item of FOOD_CATALOG) {
    assert.ok(!foodIds.has(item.id), `Duplicate food id: ${item.id}`);
    foodIds.add(item.id);
    assert.ok(item.calories >= 0 && item.proteinG >= 0 && item.carbsG >= 0 && item.fatG >= 0);
  }

  const planIds = new Set<string>();
  const indianPlans = DIET_PLANS.filter((p) => p.style === 'indian');
  assert.ok(indianPlans.length >= 3, 'Expected 3 Indian diet plans');
  for (const plan of DIET_PLANS) {
    assert.ok(!planIds.has(plan.id), `Duplicate plan id: ${plan.id}`);
    planIds.add(plan.id);
    assert.ok(plan.meals.length >= 4, `Expected >=4 meals in ${plan.id}`);
  }
});
