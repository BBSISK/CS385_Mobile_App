/**
 * Carbon calculator for the CS385 Student Marketplace.
 *
 * Estimates the CO₂e saved when an item (clothes, accessories, electricals or books) is swapped
 * instead of bought new, and converts it into the points shown in the app.
 *
 *   kg CO₂e saved = typical weight (kg) × emission factor (kg CO₂e per kg) × displacement rate
 *   points        = round(kg CO₂e saved × POINTS_PER_KG)
 *
 * All functions here are pure (no network, no state), so they work offline and are easy to test.
 * Later, the emission factors will come from the `carbon_factors` table in Supabase, which an
 * Edge Function fills from the Climatiq API. The table below is the offline fallback and the
 * source of truth until then. Sources for every number belong in docs/carbon-credits.md.
 */

/** The four headings items are listed under (Home filter, Browse sections, List form). */
export const DEPARTMENTS = ['Clothes', 'Accessories', 'Electrical', 'Books'] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** The item types offered under each heading, in the order they're shown. */
export const TYPES_BY_DEPARTMENT = {
  Clothes: ['Tops', 'Bottoms', 'Outerwear', 'Dresses', 'Footwear'],
  Accessories: ['Bags', 'Scarves & hats', 'Belts & other'],
  Electrical: [
    'Laptops',
    'Tablets & e-readers',
    'Phones',
    'Monitors & IT accessories',
    'Headphones & speakers',
    'Kitchen appliances',
    'Lamps & fans',
    'Mini fridges',
  ],
  Books: ['Textbooks', 'Hardbacks', 'Paperbacks'],
} as const satisfies Record<Department, readonly string[]>;

/**
 * Types that existing listings and swaps may still use but the form no longer offers.
 * "Accessories" was a single type before it became a heading; it keeps working (and keeps its
 * points) so nothing already listed or swapped breaks.
 */
export const LEGACY_SUBCATEGORIES = ['Accessories'] as const;

/** Types offered when listing an item. */
export const LISTABLE_SUBCATEGORIES = DEPARTMENTS.flatMap((d) => TYPES_BY_DEPARTMENT[d]);

/** Every type the calculator understands: the listable ones plus the legacy ones. */
export const SUBCATEGORIES = [
  ...DEPARTMENTS.flatMap((d) => TYPES_BY_DEPARTMENT[d]),
  ...LEGACY_SUBCATEGORIES,
] as const;

/** One of the supported item types (sub-categories). */
export type Subcategory =
  (typeof TYPES_BY_DEPARTMENT)[Department][number] | (typeof LEGACY_SUBCATEGORIES)[number];

/**
 * The heading an item type belongs to.
 * @returns the department, or null if the type isn't supported
 */
export function departmentOf(subcategory: string): Department | null {
  if ((LEGACY_SUBCATEGORIES as readonly string[]).includes(subcategory)) return 'Accessories';
  return (
    DEPARTMENTS.find((d) => (TYPES_BY_DEPARTMENT[d] as readonly string[]).includes(subcategory)) ??
    null
  );
}

/** The numbers used to estimate the footprint of one sub-category. */
export interface CarbonFactor {
  /** Typical weight of one item, in kg. */
  weightKg: number;
  /** Production emissions per kg of product, in kg CO₂e per kg. */
  kgCo2ePerKg: number;
  /** Which official factor that is, for the "How carbon credits work" page. */
  factorName: MaterialFactorName;
}

/**
 * Where the clothing emission factor comes from. Shown in docs/carbon-credits.md and kept
 * here so the code says exactly which Climatiq factor it uses.
 */
export const CLOTHING_FACTOR_SOURCE = {
  provider: 'Climatiq',
  activityId: 'consumer_goods-type_clothing_primary_material_production',
  factorId: 'b510ce09-872e-82c3-8cbe-823f1ce5ecbc',
  dataset: 'BEIS/DESNZ Greenhouse gas reporting: conversion factors 2026',
  region: 'GB',
  lcaScope: 'cradle_to_gate',
} as const;

/**
 * Clothing emission factor: 22,310 kg CO₂e per tonne = 22.31 kg CO₂e per kg of clothing
 * (UK government factor via Climatiq; see {@link CLOTHING_FACTOR_SOURCE}).
 * Cradle-to-gate only, so it leaves out transport, retail and washing: our estimates are
 * deliberately on the low side rather than overclaiming.
 */
export const CLOTHING_KG_CO2E_PER_KG = 22.31;

/**
 * Official factors for the other materials, from the same UK government (DESNZ) 2026 table,
 * "Material use", column "Primary material production" (kg CO₂e per tonne ÷ 1000 = per kg).
 * Cradle-to-gate like the clothing factor. DESNZ's own "Books" row is blank in 2026, so books
 * use "Paper and board: paper": it covers making the paper but not printing or binding, so
 * book estimates are on the low side too.
 */
export const MATERIAL_FACTORS = {
  Clothing: CLOTHING_KG_CO2E_PER_KG, // DESNZ: Other / Clothing, 22,310 kg CO₂e per tonne
  'IT equipment': 24.86547556, // DESNZ: Electrical items - IT, 24,865.48 per tonne
  'Small electricals': 5.64794563, // DESNZ: Electrical items - small, 5,647.95 per tonne
  'Fridges and freezers': 4.36333333, // DESNZ: Electrical items - fridges and freezers
  Paper: 1.34359114, // DESNZ: Paper and board: paper, 1,343.59 per tonne
} as const;

export type MaterialFactorName = keyof typeof MATERIAL_FACTORS;

export const MATERIAL_FACTOR_SOURCE = {
  dataset: 'UK Government GHG Conversion Factors for Company Reporting 2026 (DESNZ)',
  table: 'Material use, primary material production',
} as const;

/**
 * Share of second-hand purchases that replace buying something new.
 * WRAP found an average resale displacement rate of 64.6% for clothing, so only that share
 * counts. There's no published rate for second-hand books or electricals yet, so they use the
 * same rate: an assumption, stated on the "How carbon credits work" page.
 */
export const DISPLACEMENT_RATE = 0.646;

/** Points awarded per kg of CO₂e saved. Kept in one place so the scale is the same everywhere. */
export const POINTS_PER_KG = 10;

const factor = (weightKg: number, factorName: MaterialFactorName): CarbonFactor => ({
  weightKg,
  kgCo2ePerKg: MATERIAL_FACTORS[factorName],
  factorName,
});

/**
 * Typical weight and emission factor for each item type.
 * Weights are typical single-item weights, our estimates (see docs/carbon-credits.md); replace
 * them with the team's own measured averages when available. Footwear, bags and belts use the
 * clothing factor as an approximation until a footwear/leather factor is chosen.
 */
export const CARBON_FACTORS: Record<Subcategory, CarbonFactor> = {
  // Clothes
  Tops: factor(0.25, 'Clothing'),
  Bottoms: factor(0.5, 'Clothing'),
  Outerwear: factor(1.2, 'Clothing'),
  Dresses: factor(0.3, 'Clothing'),
  Footwear: factor(0.9, 'Clothing'),
  // Accessories
  Bags: factor(0.6, 'Clothing'),
  'Scarves & hats': factor(0.15, 'Clothing'),
  'Belts & other': factor(0.15, 'Clothing'),
  Accessories: factor(0.1, 'Clothing'), // legacy type, unchanged
  // Electrical
  Laptops: factor(1.8, 'IT equipment'),
  'Tablets & e-readers': factor(0.45, 'IT equipment'),
  Phones: factor(0.2, 'IT equipment'),
  'Monitors & IT accessories': factor(2.5, 'IT equipment'),
  'Headphones & speakers': factor(0.4, 'Small electricals'),
  'Kitchen appliances': factor(1.5, 'Small electricals'),
  'Lamps & fans': factor(1.2, 'Small electricals'),
  'Mini fridges': factor(15, 'Fridges and freezers'),
  // Books
  Textbooks: factor(1.2, 'Paper'),
  Hardbacks: factor(0.7, 'Paper'),
  Paperbacks: factor(0.3, 'Paper'),
};

/** The estimated impact of swapping one item. */
export interface CarbonImpact {
  /** kg CO₂e saved, rounded to 1 decimal place for display. */
  kgCo2e: number;
  /** Points earned for the swap (a whole number). */
  points: number;
}

/**
 * Checks whether a string is a supported sub-category.
 * Item data arrives as plain strings (mock data now, Supabase later), so screens use this
 * before calling the calculator.
 * @param value - any string, e.g. an item's `subcategory` field
 * @returns true if the value is one of {@link SUBCATEGORIES} (including legacy types)
 */
export function isSubcategory(value: string): value is Subcategory {
  return (SUBCATEGORIES as readonly string[]).includes(value);
}

/**
 * Estimates the kg CO₂e saved by swapping one item instead of buying it new.
 * @param subcategory - the item's type, e.g. "Laptops"
 * @param factors - the factor table to use; defaults to the built-in table, and lets
 *   Supabase values be passed in later without changing this function
 * @returns kg CO₂e saved, unrounded (round only for display, so totals stay accurate)
 */
export function estimateCo2e(
  subcategory: Subcategory,
  factors: Record<Subcategory, CarbonFactor> = CARBON_FACTORS,
): number {
  const { weightKg, kgCo2ePerKg } = factors[subcategory];
  return weightKg * kgCo2ePerKg * DISPLACEMENT_RATE;
}

/**
 * Converts kg CO₂e saved into points.
 * @param kgCo2e - kg CO₂e saved
 * @returns a whole number of points; 0 for negative, NaN or infinite input, so bad data
 *   can never award or remove points
 */
export function pointsFromCo2e(kgCo2e: number): number {
  if (!Number.isFinite(kgCo2e) || kgCo2e <= 0) return 0;
  return Math.round(kgCo2e * POINTS_PER_KG);
}

/**
 * Convenience helper for screens: the impact of swapping an item, from its sub-category string.
 * @param subcategory - the item's `subcategory` field
 * @returns the rounded kg CO₂e and points, or null if the sub-category isn't supported
 *   (screens should then hide the estimate rather than show a wrong number)
 */
export function estimateImpact(subcategory: string): CarbonImpact | null {
  if (!isSubcategory(subcategory)) return null;
  const kg = estimateCo2e(subcategory);
  return { kgCo2e: Math.round(kg * 10) / 10, points: pointsFromCo2e(kg) };
}
