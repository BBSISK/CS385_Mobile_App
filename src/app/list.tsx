// src/app/list.tsx
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform } from 'react-native';
import { addItem } from '../api/items';
import ListingForm from '../components/ListingForm';
import TopBar from '../components/TopBar';
import { EMPTY_DRAFT } from '../lib/listing';

/** List an item. On success the new item opens in Item detail and the form is cleared. */
export default function List() {
  const router = useRouter();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TopBar title="List an item" />
      <ListingForm
        initial={EMPTY_DRAFT}
        submitLabel="List item"
        resetOnSuccess
        onSubmit={async (draft) => {
          const item = await addItem(draft); // uploads photos, then saves the listing
          router.push({ pathname: '/item/[id]', params: { id: item.id } });
        }}
      />
    </KeyboardAvoidingView>
  );
}
