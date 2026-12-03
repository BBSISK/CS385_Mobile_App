// src/app/edit/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import { useIsMine, useItem, updateItem } from '../../api/items';
import ListingForm from '../../components/ListingForm';
import TopBar from '../../components/TopBar';
import { draftFromItem } from '../../lib/listing';

/**
 * Edit your own listing (reached from Wardrobe → My items, or Item detail). Uses the same form
 * as List. Swapped items, and other people's items, can't be edited.
 */
export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const item = useItem(id);
  const isMine = useIsMine(item);

  const back = () => router.back();
  const message = (text: string) => (
    <View style={{ flex: 1, alignItems: 'center', padding: 32, gap: 16 }}>
      <Text
        variant="bodyLarge"
        style={{ textAlign: 'center', color: theme.colors.onSurfaceVariant }}
      >
        {text}
      </Text>
      <Button mode="contained-tonal" onPress={back}>
        Go back
      </Button>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TopBar title="Edit listing" leftIcon="arrow-left" onLeftPress={back} />
      {!item ? (
        message('This listing doesn’t exist any more.')
      ) : !isMine ? (
        message('You can only edit your own listings.')
      ) : item.status !== 'Active' ? (
        message('This item has already been swapped, so it can’t be edited.')
      ) : (
        <ListingForm
          // key: start from fresh values if a different listing is opened
          key={item.id}
          initial={draftFromItem(item)}
          submitLabel="Save changes"
          onSubmit={async (draft) => {
            await updateItem(item, draft);
            router.replace({ pathname: '/item/[id]', params: { id: item.id } });
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
}
