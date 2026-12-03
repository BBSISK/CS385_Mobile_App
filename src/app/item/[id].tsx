// src/app/item/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Chip, Divider, IconButton, Snackbar, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CarbonImpact from '../../components/CarbonImpact';
import ItemImage from '../../components/ItemImage';
import { iconForType } from '../../constants/itemTypes';
import { useAuth } from '../../api/auth';
import { useIsMine, useItem } from '../../api/items';
import { requestSwap, useMyRequestFor, useMySwaps } from '../../api/swaps';
import SwapCard from '../../components/SwapCard';

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [liked, setLiked] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const { user } = useAuth();
  const mySwaps = useMySwaps();

  const item = useItem(id);
  const isMine = useIsMine(item); // hooks before the early return below
  const myRequest = useMyRequestFor(id);

  if (!item) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Item not found</Text>
      </View>
    );
  }

  async function request() {
    if (!item) return;
    setRequesting(true);
    try {
      await requestSwap(item, mySwaps);
      setMessage(`Request sent to @${item.ownerName ?? 'the owner'}`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Couldn’t send the request. Try again.');
    } finally {
      setRequesting(false);
    }
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <IconButton icon="arrow-left" onPress={() => router.back()} />

        <View
          style={{
            height: 320,
            marginHorizontal: 16,
            borderRadius: 28,
            backgroundColor: theme.colors.secondaryContainer,
            overflow: 'hidden', // clip the photo to the rounded corners
          }}
        >
          <ItemImage
            uri={item.image}
            label={item.title}
            iconSize={96}
            placeholderIcon={iconForType(item.subcategory)}
          />
          <IconButton
            icon={liked ? 'heart' : 'heart-outline'}
            mode="contained"
            containerColor="#fff"
            onPress={() => setLiked(!liked)}
            style={{ position: 'absolute', right: 8, bottom: 8 }}
          />
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 16 }}>
          <Text variant="titleLarge">{item.title}</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
            {[item.condition, item.size, `Uploaded ${item.uploaded}`].filter(Boolean).join(' · ')}
            {item.ownerName && !isMine ? ` · by @${item.ownerName}` : ''}
          </Text>

          <View style={{ marginTop: 16 }}>
            <CarbonImpact subcategory={item.subcategory} />
          </View>

          {/* Description is optional when listing, so only show the section if there is one. */}
          {item.description !== '' && (
            <>
              <Divider style={{ marginVertical: 16 }} />
              <Text variant="titleSmall">Description</Text>
              <Text variant="bodyMedium" style={{ marginTop: 4 }}>
                {item.description}
              </Text>
            </>
          )}

          <Divider style={{ marginVertical: 16 }} />

          <Text variant="titleSmall">Preferred pick up</Text>
          <Text variant="bodyMedium" style={{ marginTop: 4 }}>
            {item.pickup}
          </Text>
        </View>
      </ScrollView>

      {isMine ? (
        // You can't request or like your own listing.
        <View style={{ flexDirection: 'row', gap: 12, padding: 16, alignItems: 'center' }}>
          <Chip icon="account-check-outline">Your listing</Chip>
          {item.status === 'Active' ? (
            <Button
              mode="contained"
              icon="pencil-outline"
              style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/edit/[id]', params: { id: item.id } })}
            >
              Edit listing
            </Button>
          ) : (
            <Button
              mode="contained-tonal"
              style={{ flex: 1 }}
              onPress={() =>
                router.navigate({ pathname: '/wardrobe', params: { section: 'My items' } })
              }
            >
              See your items
            </Button>
          )}
        </View>
      ) : myRequest ? (
        // Already asked: show where the swap is up to, with the next step.
        <SwapCard swap={myRequest} userId={user?.id ?? ''} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
          <Button
            mode="contained"
            style={{ flex: 2 }}
            onPress={request}
            loading={requesting}
            disabled={requesting || item.status === 'Completed'}
          >
            {item.status === 'Completed' ? 'Swapped' : 'Request'}
          </Button>
          <Button mode="contained-tonal" style={{ flex: 1 }} onPress={() => setLiked(!liked)}>
            {liked ? 'Liked' : 'Like'}
          </Button>
        </View>
      )}

      <Snackbar visible={message !== null} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
    </View>
  );
}
