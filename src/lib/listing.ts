/**
 * Rules for listing an item (the List and Edit screens).
 * Pure functions, so the rules are unit-tested and the screen only shows the messages.
 */
import { Department, departmentOf, isSubcategory } from './carbon';

/** Who a clothing or accessory item is for. Not asked for electricals or books. */
export const LISTING_CATEGORIES = ['Women', 'Men', 'Sportswear', 'Designer'] as const;

/** How worn the item is, best first. */
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;

/** Sizes offered on the form. */
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One size'] as const;

/** A listing can have at most this many photos. */
export const MAX_PHOTOS = 3;

export const TITLE_LIMITS = { min: 3, max: 60 } as const;
export const DESCRIPTION_MAX = 500;
export const PICKUP_LIMITS = { min: 3, max: 100 } as const;

/** What the student has typed or picked so far. Empty string means "not chosen yet". */
export interface ListingDraft {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  condition: string;
  size: string;
  pickup: string;
  /** Local photo URIs from the camera or gallery. */
  photos: string[];
}

/** One message per field that has a problem. An empty object means the listing is valid. */
export type ListingErrors = Partial<Record<keyof ListingDraft, string>>;

/** A blank form. */
export const EMPTY_DRAFT: ListingDraft = {
  title: '',
  description: '',
  category: '',
  subcategory: '',
  condition: '',
  size: '',
  pickup: '',
  photos: [],
};

const oneOf = (list: readonly string[], value: string) => list.includes(value);

/**
 * Whether to ask "who it's for" (Women, Men…). Asked for clothes and accessories, and while no
 * heading has been chosen yet (so a blank form still lists everything that's missing).
 */
export function needsWhoFor(department: Department | null): boolean {
  return department === null || department === 'Clothes' || department === 'Accessories';
}

/** Whether to ask for a size: only for clothes (and while no heading has been chosen). */
export function needsSize(department: Department | null): boolean {
  return department === null || department === 'Clothes';
}

/**
 * Clears fields that don't apply to the chosen heading, so a book isn't saved with an old
 * "Women" or "M" left over from switching headings on the form.
 */
export function cleanDraft(draft: ListingDraft): ListingDraft {
  const department = departmentOf(draft.subcategory);
  return {
    ...draft,
    category: needsWhoFor(department) ? draft.category : '',
    size: needsSize(department) ? draft.size : '',
  };
}

/**
 * Checks a draft listing.
 * Photos are optional. "Who it's for" and size are only checked where they apply (see
 * needsWhoFor and needsSize).
 * @param draft - the form values
 * @returns a message for each invalid field; `{}` when everything is fine
 */
export function validateListing(
  draft: ListingDraft,
  /** When editing: the listing's current size, allowed even if it isn't one of SIZES (e.g. "10"). */
  keepSize?: string,
): ListingErrors {
  const errors: ListingErrors = {};
  const title = draft.title.trim();
  const pickup = draft.pickup.trim();

  if (title.length < TITLE_LIMITS.min) {
    errors.title = `Add a title of at least ${TITLE_LIMITS.min} characters`;
  } else if (title.length > TITLE_LIMITS.max) {
    errors.title = `Keep the title under ${TITLE_LIMITS.max} characters`;
  }

  if (draft.description.trim().length > DESCRIPTION_MAX) {
    errors.description = `Keep the description under ${DESCRIPTION_MAX} characters`;
  }

  const department = departmentOf(draft.subcategory);
  if (needsWhoFor(department) && !oneOf(LISTING_CATEGORIES, draft.category)) {
    errors.category = 'Choose who it’s for';
  }
  if (!isSubcategory(draft.subcategory)) errors.subcategory = 'Choose the type of item';
  if (!oneOf(CONDITIONS, draft.condition)) errors.condition = 'Choose the condition';
  if (
    needsSize(department) &&
    !oneOf(SIZES, draft.size) &&
    !(keepSize && draft.size === keepSize)
  ) {
    errors.size = 'Choose a size';
  }

  if (pickup.length < PICKUP_LIMITS.min) {
    errors.pickup = 'Say where on campus to pick it up';
  } else if (pickup.length > PICKUP_LIMITS.max) {
    errors.pickup = `Keep the pickup details under ${PICKUP_LIMITS.max} characters`;
  }

  if (draft.photos.length > MAX_PHOTOS) errors.photos = `Add up to ${MAX_PHOTOS} photos`;

  return errors;
}

/** The form values for an existing listing, so it can be edited. */
export function draftFromItem(item: {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  condition: string;
  size: string;
  pickup: string;
  photos?: string[];
  image?: string;
}): ListingDraft {
  return {
    title: item.title,
    description: item.description ?? '',
    category: item.category,
    subcategory: item.subcategory,
    condition: item.condition,
    size: item.size,
    pickup: item.pickup,
    photos: item.photos?.length ? [...item.photos] : item.image ? [item.image] : [],
  };
}

/** True when the draft has no errors. */
export function isListingValid(draft: ListingDraft): boolean {
  return Object.keys(validateListing(draft)).length === 0;
}
