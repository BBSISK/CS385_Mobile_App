// src/constants/itemTypes.ts
/**
 * Icons for each heading and item type (Material Community Icons names). Shown on Browse tiles
 * and on items without a photo. UI only: the types themselves live in src/lib/carbon.ts.
 */
import type { Department } from '../lib/carbon';

export const DEPARTMENT_ICONS: Record<Department, string> = {
  Clothes: 'tshirt-crew-outline',
  Accessories: 'bag-personal-outline',
  Electrical: 'laptop',
  Books: 'book-open-variant',
};

const TYPE_ICONS: Record<string, string> = {
  'Scarves & hats': 'hat-fedora',
  Laptops: 'laptop',
  'Tablets & e-readers': 'tablet',
  Phones: 'cellphone',
  'Monitors & IT accessories': 'monitor',
  'Headphones & speakers': 'headphones',
  'Kitchen appliances': 'kettle',
  'Lamps & fans': 'lamp',
  'Mini fridges': 'fridge-outline',
  Textbooks: 'book-education-outline',
  Hardbacks: 'book-outline',
  Paperbacks: 'book-open-page-variant-outline',
};

/** The icon for an item type, or undefined to use the default placeholder. */
export function iconForType(subcategory: string): string | undefined {
  return TYPE_ICONS[subcategory];
}
