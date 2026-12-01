import type { FoodCatalogItem, FoodFilterKey } from '../types/fitness';

export interface FoodFilterOption {
  key: FoodFilterKey;
  label: string;
}

export const FOOD_FILTER_OPTIONS: FoodFilterOption[] = [
  { key: 'all', label: 'All' },
  { key: 'indian', label: 'All Indian' },
  { key: 'south-indian', label: 'South Indian' },
  { key: 'north-indian', label: 'North Indian' },
  { key: 'sprouts-veg', label: 'Sprouts & Veg' },
  { key: 'non-veg-egg', label: 'Chicken, Fish & Egg' },
  { key: 'rice-roti', label: 'Rice & Roti' },
  { key: 'snacks-drinks', label: 'Snacks & Drinks' },
  { key: 'global', label: 'Global' },
];

export function filterFoodCatalog(
  catalog: FoodCatalogItem[],
  query: string,
  activeFilter: FoodFilterKey = 'all'
): FoodCatalogItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const terms = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

  return catalog.filter((item) => {
    const cuisine = item.cuisine ?? 'global';
    const tags = item.tags ?? [];

    // Filter chip match
    if (activeFilter === 'indian' && cuisine !== 'indian') {
      return false;
    }
    if (activeFilter === 'global' && cuisine !== 'global') {
      return false;
    }
    if (
      activeFilter !== 'all' &&
      activeFilter !== 'indian' &&
      activeFilter !== 'global'
    ) {
      if (!tags.includes(activeFilter)) {
        return false;
      }
    }

    // Text search across name, serving label, category, cuisine, and tags
    if (terms.length === 0) return true;

    const haystack = [
      item.name,
      item.servingLabel,
      item.category,
      cuisine,
      ...tags,
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}
