// src/components/ListingForm.tsx
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import {
  Department,
  departmentOf,
  DEPARTMENTS,
  LEGACY_SUBCATEGORIES,
  TYPES_BY_DEPARTMENT,
} from '../lib/carbon';
import {
  CONDITIONS,
  DESCRIPTION_MAX,
  LISTING_CATEGORIES,
  ListingDraft,
  MAX_PHOTOS,
  SIZES,
  TITLE_LIMITS,
  cleanDraft,
  needsSize,
  needsWhoFor,
  validateListing,
} from '../lib/listing';
import CarbonImpact from './CarbonImpact';
import ChipRow from './ChipRow';
import PhotoPicker from './PhotoPicker';

type Props = {
  /** Starting values: a blank form to list, or the listing's current values to edit. */
  initial: ListingDraft;
  /** Button text, e.g. "List item" or "Save changes". */
  submitLabel: string;
  /** Saves the checked form. Throw an Error to show its message under the button. */
  onSubmit: (draft: ListingDraft) => Promise<void>;
  /** Clear the form after a successful save (for listing several items in a row). */
  resetOnSuccess?: boolean;
};

/**
 * The listing form shared by List and Edit: photos, details and pickup, with a live estimate of
 * the carbon saving and points as soon as the type of item is chosen.
 */
export default function ListingForm({ initial, submitLabel, onSubmit, resetOnSuccess }: Props) {
  const [draft, setDraft] = useState<ListingDraft>(initial);
  // Only show errors after the first attempt, so a blank form doesn't start out red.
  const [triedToSubmit, setTriedToSubmit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // A listing being edited may have a size that isn't on the chips (e.g. "10"): keep it.
  const keepSize = (SIZES as readonly string[]).includes(initial.size) ? undefined : initial.size;
  const sizeOptions = keepSize ? [keepSize, ...SIZES] : [...SIZES];

  // First the heading (Clothes, Accessories, Electrical, Books), then the type under it. Only the
  // types for the chosen heading are shown, so the list never gets too long.
  const [department, setDepartment] = useState<Department | null>(
    departmentOf(initial.subcategory),
  );
  const typeOptions: string[] = department ? [...TYPES_BY_DEPARTMENT[department]] : [];
  // An older listing may use a type that's no longer offered (e.g. "Accessories"): keep it.
  if (
    department &&
    (LEGACY_SUBCATEGORIES as readonly string[]).includes(initial.subcategory) &&
    departmentOf(initial.subcategory) === department
  ) {
    typeOptions.push(initial.subcategory);
  }

  const errors = triedToSubmit ? validateListing(draft, keepSize) : {};
  const set = <K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const chooseDepartment = (next: string) => {
    const d = next as Department;
    if (d === department) return;
    setDepartment(d);
    set('subcategory', ''); // the old type belongs to the other heading
  };

  async function submit() {
    setTriedToSubmit(true);
    if (Object.keys(validateListing(draft, keepSize)).length > 0) return;
    const ready = cleanDraft(draft); // drop "who it's for" / size where they don't apply

    setSaving(true);
    setSaveError(null);
    try {
      await onSubmit(ready);
      if (resetOnSuccess) {
        setDraft(initial);
        setTriedToSubmit(false);
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Couldn’t save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  const label = (text: string) => (
    <Text variant="titleSmall" style={{ marginTop: 20, marginBottom: 8, paddingHorizontal: 16 }}>
      {text}
    </Text>
  );
  const error = (message?: string) =>
    message ? (
      <HelperText type="error" style={{ paddingHorizontal: 16 }}>
        {message}
      </HelperText>
    ) : null;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      {label('Photos')}
      <View style={{ paddingHorizontal: 16 }}>
        <PhotoPicker
          photos={draft.photos}
          onChange={(photos) => set('photos', photos)}
          max={MAX_PHOTOS}
          error={errors.photos}
        />
      </View>

      <View style={{ paddingHorizontal: 16, gap: 4 }}>
        <TextInput
          mode="outlined"
          label="Title"
          testID="title-input"
          value={draft.title}
          onChangeText={(v) => set('title', v)}
          maxLength={TITLE_LIMITS.max}
          error={!!errors.title}
        />
        {errors.title && <HelperText type="error">{errors.title}</HelperText>}

        <TextInput
          mode="outlined"
          label="Description (optional)"
          testID="description-input"
          value={draft.description}
          onChangeText={(v) => set('description', v)}
          multiline
          numberOfLines={3}
          maxLength={DESCRIPTION_MAX}
          style={{ marginTop: 8 }}
          error={!!errors.description}
        />
        {errors.description && <HelperText type="error">{errors.description}</HelperText>}
      </View>

      {label('What are you listing?')}
      <ChipRow options={[...DEPARTMENTS]} active={department ?? ''} onSelect={chooseDepartment} />
      {!department && error(errors.subcategory)}

      {department && (
        <>
          {label('Type of item')}
          <ChipRow
            options={typeOptions}
            active={draft.subcategory}
            onSelect={(v) => set('subcategory', v)}
          />
          {error(errors.subcategory)}
        </>
      )}

      {/* Live estimate from the same calculator as Item detail; hidden until a type is chosen. */}
      {draft.subcategory !== '' && (
        <View style={{ paddingHorizontal: 16, marginTop: 12, gap: 4 }}>
          <CarbonImpact subcategory={draft.subcategory} />
          <Text variant="bodySmall">
            You and the person who receives it each earn these points when the swap is completed.
          </Text>
        </View>
      )}

      {/* Shown once a heading is picked, and only where it applies. */}
      {department && needsWhoFor(department) && (
        <>
          {label('Who it’s for')}
          <ChipRow
            options={[...LISTING_CATEGORIES]}
            active={draft.category}
            onSelect={(v) => set('category', v)}
          />
          {error(errors.category)}
        </>
      )}

      {label('Condition')}
      <ChipRow
        options={[...CONDITIONS]}
        active={draft.condition}
        onSelect={(v) => set('condition', v)}
      />
      {error(errors.condition)}

      {department && needsSize(department) && (
        <>
          {label('Size')}
          <ChipRow options={sizeOptions} active={draft.size} onSelect={(v) => set('size', v)} />
          {error(errors.size)}
        </>
      )}

      {label('Pickup on campus')}
      <View style={{ paddingHorizontal: 16 }}>
        <TextInput
          mode="outlined"
          label="Where and when, e.g. Library entrance, 1pm Mondays"
          testID="pickup-input"
          value={draft.pickup}
          onChangeText={(v) => set('pickup', v)}
          error={!!errors.pickup}
        />
        {errors.pickup && <HelperText type="error">{errors.pickup}</HelperText>}

        <Button
          mode="contained"
          onPress={submit}
          loading={saving}
          disabled={saving}
          style={{ marginTop: 24 }}
        >
          {submitLabel}
        </Button>
        {saveError && <HelperText type="error">{saveError}</HelperText>}
      </View>
    </ScrollView>
  );
}
