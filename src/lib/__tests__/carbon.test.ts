import { describe, expect, it } from '@jest/globals';
import {
  CARBON_FACTORS,
  CarbonFactor,
  CLOTHING_FACTOR_SOURCE,
  CLOTHING_KG_CO2E_PER_KG,
  DISPLACEMENT_RATE,
  estimateCo2e,
  estimateImpact,
  isSubcategory,
  pointsFromCo2e,
  POINTS_PER_KG,
  Subcategory,
  SUBCATEGORIES,
  DEPARTMENTS,
  departmentOf,
  LISTABLE_SUBCATEGORIES,
} from '../carbon';

describe('carbon factor table', () => {
  it('has an entry for every type the Browse and List screens show', () => {
    LISTABLE_SUBCATEGORIES.forEach((name) => {
      expect(isSubcategory(name)).toBe(true);
      expect(CARBON_FACTORS[name as Subcategory]).toBeDefined();
    });
  });

  it('has a positive weight and factor for every sub-category', () => {
    SUBCATEGORIES.forEach((s) => {
      expect(CARBON_FACTORS[s].weightKg).toBeGreaterThan(0);
      expect(CARBON_FACTORS[s].kgCo2ePerKg).toBeGreaterThan(0);
    });
  });

  it('uses a displacement rate between 0 and 1', () => {
    expect(DISPLACEMENT_RATE).toBeGreaterThan(0);
    expect(DISPLACEMENT_RATE).toBeLessThanOrEqual(1);
  });
});

describe('clothing emission factor', () => {
  it('matches the Climatiq factor recorded in CLOTHING_FACTOR_SOURCE (22,310 kg per tonne)', () => {
    expect(CLOTHING_KG_CO2E_PER_KG).toBeCloseTo(22310 / 1000);
    expect(CLOTHING_FACTOR_SOURCE.activityId).toBe(
      'consumer_goods-type_clothing_primary_material_production',
    );
  });

  it('is used for every clothes and accessories type', () => {
    SUBCATEGORIES.filter((s) => ['Clothes', 'Accessories'].includes(departmentOf(s)!)).forEach(
      (s) => {
        expect(CARBON_FACTORS[s].kgCo2ePerKg).toBe(CLOTHING_KG_CO2E_PER_KG);
      },
    );
  });
});

describe('isSubcategory', () => {
  it('accepts a supported sub-category', () => {
    expect(isSubcategory('Outerwear')).toBe(true);
  });

  it('rejects unknown values, wrong case and the old categories', () => {
    expect(isSubcategory('Hats')).toBe(false);
    expect(isSubcategory('tops')).toBe(false);
    expect(isSubcategory('Electrical')).toBe(false);
    expect(isSubcategory('')).toBe(false);
  });
});

describe('estimateCo2e', () => {
  it('multiplies weight × factor × displacement rate', () => {
    const { weightKg, kgCo2ePerKg } = CARBON_FACTORS.Tops;
    expect(estimateCo2e('Tops')).toBeCloseTo(weightKg * kgCo2ePerKg * DISPLACEMENT_RATE);
  });

  it('gives a coat a bigger saving than a top', () => {
    expect(estimateCo2e('Outerwear')).toBeGreaterThan(estimateCo2e('Tops'));
  });

  it('uses a custom factor table when one is passed in (e.g. updated factors)', () => {
    const custom: Record<Subcategory, CarbonFactor> = {
      ...CARBON_FACTORS,
      Tops: { weightKg: 1, kgCo2ePerKg: 10, factorName: 'Clothing' },
    };
    expect(estimateCo2e('Tops', custom)).toBeCloseTo(10 * DISPLACEMENT_RATE);
  });
});

describe('pointsFromCo2e', () => {
  it('converts kg to points using POINTS_PER_KG', () => {
    expect(pointsFromCo2e(2)).toBe(2 * POINTS_PER_KG);
  });

  it('always returns a whole number', () => {
    expect(Number.isInteger(pointsFromCo2e(3.2345))).toBe(true);
  });

  it.each([0, -5, NaN, Infinity, -Infinity])('returns 0 for invalid input %p', (bad) => {
    expect(pointsFromCo2e(bad)).toBe(0);
  });
});

describe('estimateImpact', () => {
  it('returns kg rounded to 1 decimal place and whole points', () => {
    const impact = estimateImpact('Bottoms');
    expect(impact).not.toBeNull();
    expect(impact!.kgCo2e).toBe(Math.round(estimateCo2e('Bottoms') * 10) / 10);
    expect(Number.isInteger(impact!.points)).toBe(true);
    expect(impact!.points).toBeGreaterThan(0);
  });

  it('works out points from the unrounded kg, not the rounded display value', () => {
    expect(estimateImpact('Tops')!.points).toBe(pointsFromCo2e(estimateCo2e('Tops')));
  });

  it('returns null for an unsupported sub-category so screens can hide it', () => {
    expect(estimateImpact('Hats')).toBeNull();
  });
});

describe('departments and non-clothing items', () => {
  it('puts every listable type under exactly one heading', () => {
    for (const type of LISTABLE_SUBCATEGORIES) {
      expect(DEPARTMENTS.filter((d) => departmentOf(type) === d)).toHaveLength(1);
    }
    expect(departmentOf('Laptops')).toBe('Electrical');
    expect(departmentOf('Textbooks')).toBe('Books');
    expect(departmentOf('Spaceships')).toBeNull();
  });

  it('keeps the old "Accessories" type working, under the Accessories heading', () => {
    expect(isSubcategory('Accessories')).toBe(true);
    expect(departmentOf('Accessories')).toBe('Accessories');
    expect(LISTABLE_SUBCATEGORIES).not.toContain('Accessories');
    expect(estimateImpact('Accessories')).toEqual({ kgCo2e: 1.4, points: 14 }); // unchanged
  });

  it('uses the official DESNZ 2026 factors for electricals and books', () => {
    expect(CARBON_FACTORS.Laptops.kgCo2ePerKg).toBeCloseTo(24.865, 3); // IT equipment
    expect(CARBON_FACTORS['Kitchen appliances'].kgCo2ePerKg).toBeCloseTo(5.648, 3); // small
    expect(CARBON_FACTORS['Mini fridges'].kgCo2ePerKg).toBeCloseTo(4.363, 3); // fridges
    expect(CARBON_FACTORS.Textbooks.kgCo2ePerKg).toBeCloseTo(1.344, 3); // paper
  });

  it.each([
    ['Laptops', 28.9, 289],
    ['Phones', 3.2, 32],
    ['Mini fridges', 42.3, 423],
    ['Textbooks', 1, 10],
    ['Paperbacks', 0.3, 3],
  ])('gives %s %p kg CO₂e and %p points', (type, kg, points) => {
    expect(estimateImpact(type)).toEqual({ kgCo2e: kg, points });
  });
});
