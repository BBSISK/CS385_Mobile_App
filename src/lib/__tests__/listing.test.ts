import { describe, expect, it } from '@jest/globals';
import {
  DESCRIPTION_MAX,
  EMPTY_DRAFT,
  isListingValid,
  ListingDraft,
  MAX_PHOTOS,
  TITLE_LIMITS,
  validateListing,
  draftFromItem,
  cleanDraft,
} from '../listing';

const valid: ListingDraft = {
  title: 'Grey hoodie',
  description: 'Worn a few times',
  category: 'Men',
  subcategory: 'Tops',
  condition: 'Good',
  size: 'M',
  pickup: 'Library entrance, 1pm Mondays',
  photos: [],
};

describe('validateListing', () => {
  it('accepts a complete listing, with or without photos', () => {
    expect(validateListing(valid)).toEqual({});
    expect(isListingValid({ ...valid, photos: ['file:///a.jpg'] })).toBe(true);
  });

  it('reports every missing field on a blank form', () => {
    expect(Object.keys(validateListing(EMPTY_DRAFT)).sort()).toEqual(
      ['category', 'condition', 'pickup', 'size', 'subcategory', 'title'].sort(),
    );
  });

  it('allows an empty description', () => {
    expect(validateListing({ ...valid, description: '' })).toEqual({});
  });

  it.each([
    ['too short', 'ab', true],
    ['only spaces', '      ', true],
    ['exactly the minimum', 'a'.repeat(TITLE_LIMITS.min), false],
    ['exactly the maximum', 'a'.repeat(TITLE_LIMITS.max), false],
    ['over the maximum', 'a'.repeat(TITLE_LIMITS.max + 1), true],
  ])('title %s', (_label, title, hasError) => {
    expect('title' in validateListing({ ...valid, title })).toBe(hasError);
  });

  it('trims spaces before checking the title length', () => {
    expect(validateListing({ ...valid, title: '  ab  ' }).title).toBeDefined();
  });

  it('rejects a description over the limit', () => {
    const description = 'a'.repeat(DESCRIPTION_MAX + 1);
    expect(validateListing({ ...valid, description }).description).toBeDefined();
  });

  it('rejects values that are not on the form', () => {
    const errors = validateListing({
      ...valid,
      category: 'Kids',
      subcategory: 'Hats',
      condition: 'Broken',
      size: 'XXXL',
    });
    expect(Object.keys(errors).sort()).toEqual(['category', 'condition', 'size', 'subcategory']);
  });

  it('rejects more than the maximum number of photos', () => {
    const photos = Array.from({ length: MAX_PHOTOS + 1 }, (_, i) => `file:///${i}.jpg`);
    expect(validateListing({ ...valid, photos }).photos).toBeDefined();
  });
});

describe('editing an existing listing', () => {
  const item = {
    title: 'Blue jeans',
    description: 'Worn twice',
    category: 'Women',
    subcategory: 'Bottoms',
    condition: 'Like new',
    size: '10',
    pickup: 'Library',
    image: 'https://example.com/a.jpg',
  };

  it('fills the form from the listing, using its photo', () => {
    expect(draftFromItem(item)).toEqual({
      title: 'Blue jeans',
      description: 'Worn twice',
      category: 'Women',
      subcategory: 'Bottoms',
      condition: 'Like new',
      size: '10',
      pickup: 'Library',
      photos: ['https://example.com/a.jpg'],
    });
  });

  it('keeps a size that isn’t on the form, only when it’s the listing’s own size', () => {
    const draft = draftFromItem(item);
    expect(validateListing(draft).size).toBe('Choose a size');
    expect(validateListing(draft, '10').size).toBeUndefined();
    expect(validateListing({ ...draft, size: '14' }, '10').size).toBe('Choose a size');
  });
});

describe('electricals and books', () => {
  const laptop = {
    title: 'Dell laptop',
    description: '',
    category: '',
    subcategory: 'Laptops',
    condition: 'Good',
    size: '',
    pickup: 'Library',
    photos: [],
  };

  it('doesn’t ask who it’s for or a size', () => {
    expect(validateListing(laptop)).toEqual({});
    expect(validateListing({ ...laptop, subcategory: 'Textbooks' })).toEqual({});
  });

  it('asks who it’s for, but not a size, for accessories', () => {
    const bag = { ...laptop, subcategory: 'Bags' };
    expect(Object.keys(validateListing(bag))).toEqual(['category']);
    expect(validateListing({ ...bag, category: 'Women' })).toEqual({});
  });

  it('clears leftover clothing fields when the item is a book', () => {
    const book = { ...laptop, subcategory: 'Paperbacks', category: 'Women', size: 'M' };
    expect(cleanDraft(book)).toMatchObject({ category: '', size: '' });
    const top = { ...laptop, subcategory: 'Tops', category: 'Men', size: 'L' };
    expect(cleanDraft(top)).toMatchObject({ category: 'Men', size: 'L' });
  });
});
