// src/app/wardrobe.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useItems } from '../api/items';
import { Button, Text, useTheme } from 'react-native-paper';
import ChipRow from '../components/ChipRow';
import ConversationList from '../components/ConversationList';
import ItemCard from '../components/ItemCard';
import SwapCard from '../components/SwapCard';
import TopBar from '../components/TopBar';
import TopTabs from '../components/TopTabs';
import TransactionRow from '../components/TransactionRow';
import { scheduled as scheduledData, transactions } from '../constants/mockData';
import { useItems, useMyItems } from '../api/items';
import { useAuth } from '../api/auth';
import { useMySwaps } from '../api/swaps';
import { transactions } from '../constants/mockData';
import { isOpen } from '../lib/swaps';

const sections = ['My items', 'Messages', 'Scheduled'];
const statuses = ['Active', 'Liked', 'Completed'];
const scheduleViews = ['Upcoming', 'Requests', 'History'];

export default function Wardrobe() {
  const theme = useTheme();
  const router = useRouter();
  // The section lives in the URL (?section=Reviews) so the side menu can open a specific tab.
  const params = useLocalSearchParams<{ section?: string }>();
  const section = params.section && sections.includes(params.section) ? params.section : 'My items';
  const setSection = (next: string) => router.setParams({ section: next });
  const [status, setStatus] = useState('Active');
  const [scheduleView, setScheduleView] = useState('Upcoming');
  const items = useItems();
  const myItems = useMyItems();
  const { user } = useAuth();
  const swaps = useMySwaps();

  // Upcoming = accepted, waiting to meet. Requests = not answered yet (incoming first).
  // History = finished: completed, declined or cancelled.
  const swapsShown = swaps
    .filter((s) =>
      scheduleView === 'Upcoming'
        ? s.status === 'accepted'
        : scheduleView === 'Requests'
          ? s.status === 'requested'
          : !isOpen(s),
    )
    .sort((a, b) => Number(b.giverId === user?.id) - Number(a.giverId === user?.id));

  // Active = your own listings. Liked still uses the demo status until likes are stored.
  const shown =
    status === 'Active'
      ? myItems.filter((i) => i.status === 'Active')
      : items.filter((i) => i.status === status);

  const empty = (message: string) => (
    <Text
      variant="bodyMedium"
      style={{ textAlign: 'center', marginTop: 32, color: theme.colors.onSurfaceVariant }}
    >
      {message}
    </Text>
  );

  const chips = (options: string[], active: string, onSelect: (o: string) => void) => (
    <View style={{ height: 44, marginVertical: 12 }}>
      <ChipRow options={options} active={active} onSelect={onSelect} />
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="MintedMU" leftIcon="menu" showAvatar />
      <TopTabs tabs={sections} active={section} onSelect={setSection} />

      {section === 'My items' && (
        <>
          {chips(statuses, status, setStatus)}
          {status === 'Completed' ? (
            <FlatList
              key="transactions"
              data={transactions}
              keyExtractor={(t) => t.id}
              renderItem={({ item }) => <TransactionRow transaction={item} />}
              ListEmptyComponent={empty('No completed transactions yet')}
            />
          ) : (
            <FlatList
              key="grid"
              data={shown}
              keyExtractor={(i) => i.id}
              numColumns={2}
              columnWrapperStyle={{ justifyContent: 'space-between' }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
              renderItem={({ item }) => (
                <ItemCard
                  item={item}
                  showLike={status === 'Liked'}
                  // Your own active listings can be edited straight from here.
                  onEdit={
                    status === 'Active'
                      ? () => router.push({ pathname: '/edit/[id]', params: { id: item.id } })
                      : undefined
                  }
                />
              )}
              ListEmptyComponent={
                status === 'Active' ? (
                  <View style={{ alignItems: 'center', gap: 12 }}>
                    {empty('You haven’t listed anything yet')}
                    <Button
                      mode="contained-tonal"
                      icon="plus"
                      onPress={() => router.navigate('/list')}
                    >
                      List an item
                    </Button>
                  </View>
                ) : (
                  empty(`No ${status.toLowerCase()} items yet`)
                )
              }
            />
          )}
        </>
      )}

      {section === 'Scheduled' && (
        <>
          {chips(scheduleViews, scheduleView, setScheduleView)}
          <FlatList
            key="swaps"
            data={swapsShown}
            keyExtractor={(s) => s.id}
            renderItem={({ item }) => (
              <SwapCard
                swap={item}
                userId={user?.id ?? ''}
                onOpenItem={() =>
                  router.push({ pathname: '/item/[id]', params: { id: item.itemId } })
                }
              />
            )}
            ListEmptyComponent={empty(
              scheduleView === 'Upcoming'
                ? 'Nothing coming up. Accepted swaps show up here.'
                : scheduleView === 'Requests'
                  ? 'No requests right now'
                  : 'No finished swaps yet',
            )}
          />
        </>
      )}

      {section === 'Messages' && <ConversationList />}
    </View>
  );
}
