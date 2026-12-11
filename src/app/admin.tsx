// src/app/admin.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  List,
  Searchbar,
  Text,
  useTheme,
} from 'react-native-paper';
import { useAdminSummary, useIsAdmin } from '../api/admin';
import { useAuth } from '../api/auth';
import StatCard from '../components/StatCard';
import TopBar from '../components/TopBar';
import TopTabs from '../components/TopTabs';
import type { AdminSummary } from '../lib/admin';
import type { AdminItemRow, AdminSwapRow } from '../backend/types';

const sections = ['Overview', 'Users', 'Credits', 'Swaps', 'Listings'];

/** "2026-12-10T14:49:00Z" → "10 Dec 2026"; missing → "—". */
function day(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Keeps the rows whose text contains the search, ignoring case. */
function matches(search: string, ...fields: (string | null | undefined)[]): boolean {
  const q = search.trim().toLowerCase();
  return !q || fields.some((f) => f?.toLowerCase().includes(q));
}

/**
 * Admin dashboard: users, carbon credits issued, swaps and listings, with campus totals.
 * Only admins (Firebase Auth `admin` claim, set by scripts/admin/set-admin.mjs) can open it;
 * the Cloud Function behind it checks the claim again, so hiding the menu link isn't the
 * only protection. Read-only: nothing on this screen changes any data.
 */
export default function Admin() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const section = params.section && sections.includes(params.section) ? params.section : 'Overview';
  const setSection = (next: string) => router.setParams({ section: next });
  const [search, setSearch] = useState('');

  const { user } = useAuth();
  const { isAdmin, checked } = useIsAdmin(user?.id ?? '');
  const { data, loading, error, generatedAt, refresh } = useAdminSummary(isAdmin);

  const header = (
    <TopBar title="Admin dashboard" leftIcon="arrow-left" onLeftPress={() => router.back()} />
  );

  if (!checked || (isAdmin && loading && !data)) {
    return (
      <View style={{ flex: 1 }}>
        {header}
        <ActivityIndicator style={{ marginTop: 48 }} accessibilityLabel="Loading" />
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={{ flex: 1 }}>
        {header}
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text variant="titleMedium">Admins only</Text>
          <Text
            variant="bodyMedium"
            style={{ marginTop: 8, textAlign: 'center', color: theme.colors.onSurfaceVariant }}
          >
            Your account isn’t a MintedMU admin. Ask the team lead to add you.
          </Text>
        </View>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={{ flex: 1 }}>
        {header}
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text variant="bodyMedium" style={{ textAlign: 'center' }}>
            {error.message}
          </Text>
          <Button mode="contained-tonal" onPress={refresh} style={{ marginTop: 16 }}>
            Try again
          </Button>
        </View>
      </View>
    );
  }

  const summary = data as AdminSummary;

  return (
    <View style={{ flex: 1 }}>
      {header}
      <TopTabs tabs={sections} active={section} onSelect={setSection} />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingTop: 8,
        }}
      >
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {loading
            ? 'Refreshing…'
            : `Snapshot ${generatedAt ? new Date(generatedAt).toLocaleTimeString('en-IE') : ''}`}
        </Text>
        <Button icon="refresh" compact onPress={refresh} disabled={loading}>
          Refresh
        </Button>
      </View>

      {section !== 'Overview' && (
        <Searchbar
          placeholder={`Search ${section.toLowerCase()}`}
          value={search}
          onChangeText={setSearch}
          style={{ marginHorizontal: 16, marginBottom: 8 }}
        />
      )}

      {section === 'Overview' && <Overview summary={summary} />}
      {section === 'Users' && <Users summary={summary} search={search} />}
      {section === 'Credits' && <Credits summary={summary} search={search} />}
      {section === 'Swaps' && <Swaps rows={summary.swapRows} search={search} />}
      {section === 'Listings' && <Listings rows={summary.itemRows} search={search} />}
    </View>
  );
}

function Overview({ summary }: { summary: AdminSummary }) {
  const t = summary.totals;
  const statusChips = (counts: Record<string, number>) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
      {Object.entries(counts)
        .sort(([, a], [, b]) => b - a)
        .map(([status, n]) => (
          <Chip key={status} compact>
            {status}: {n}
          </Chip>
        ))}
    </View>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          rowGap: 16,
        }}
      >
        <StatCard value={t.pointsAwarded.toLocaleString()} label="Credits issued (points)" wide />
        <StatCard value={String(t.users)} label={`Users · ${t.admins} admin`} />
        <StatCard value={String(t.activeLast7Days)} label="Signed in, last 7 days" />
        <StatCard value={String(t.completedSwaps)} label="Completed swaps" />
        <StatCard value={String(t.kgCo2e)} unit="kg CO₂e" label="Saved (once per swap)" />
        <StatCard value={String(t.openSwaps)} label="Open swap requests" />
        <StatCard value={String(t.activeListings)} label={`Active listings of ${t.listings}`} />
      </View>

      <Text variant="titleMedium" style={{ marginTop: 24 }}>
        Swaps by status
      </Text>
      {statusChips(summary.swapsByStatus)}

      <Text variant="titleMedium" style={{ marginTop: 24 }}>
        Listings by status
      </Text>
      {statusChips(summary.listingsByStatus)}
    </ScrollView>
  );
}

function Users({ summary, search }: { summary: AdminSummary; search: string }) {
  const theme = useTheme();
  const rows = useMemo(
    () => summary.users.filter((u) => matches(search, u.email, u.username)),
    [summary.users, search],
  );
  return (
    <FlatList
      data={rows}
      keyExtractor={(u) => u.id}
      contentContainerStyle={{ paddingBottom: 24 }}
      ListEmptyComponent={<Empty text="No users match." />}
      renderItem={({ item: u }) => (
        <List.Item
          title={`@${u.username}${u.admin ? '  · admin' : ''}${u.disabled ? '  · disabled' : ''}`}
          description={
            `${u.email}\n` +
            `Joined ${day(u.createdAt)} · last in ${day(u.lastSignInAt)}\n` +
            `${u.itemsGiven} given · ${u.itemsReceived} received · ${u.listings} listing${u.listings === 1 ? '' : 's'}`
          }
          descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon={u.admin ? 'shield-account' : 'account'} />}
          right={() => (
            <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
              <Text variant="titleMedium">{u.points.toLocaleString()}</Text>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                points
              </Text>
            </View>
          )}
        />
      )}
    />
  );
}

function Credits({ summary, search }: { summary: AdminSummary; search: string }) {
  const rows = useMemo(
    () => summary.credits.filter((c) => matches(search, c.username, c.subcategory, c.role)),
    [summary.credits, search],
  );
  return (
    <FlatList
      data={rows}
      keyExtractor={(c) => `${c.exchangeId}:${c.userId}`}
      contentContainerStyle={{ paddingBottom: 24 }}
      ListEmptyComponent={<Empty text="No credits issued yet." />}
      renderItem={({ item: c }) => (
        <List.Item
          title={`+${c.points} to @${c.username}`}
          description={`${c.role === 'giver' ? 'Gave' : 'Received'} ${c.subcategory} · ${
            Math.round(c.kgCo2e * 10) / 10
          } kg CO₂e · ${day(c.createdAt)}`}
          left={(props) => <List.Icon {...props} icon="leaf" />}
        />
      )}
    />
  );
}

function Swaps({ rows, search }: { rows: AdminSwapRow[]; search: string }) {
  const shown = useMemo(
    () => rows.filter((s) => matches(search, s.itemTitle, s.giverName, s.receiverName, s.status)),
    [rows, search],
  );
  return (
    <FlatList
      data={shown}
      keyExtractor={(s) => s.id}
      contentContainerStyle={{ paddingBottom: 24 }}
      ListEmptyComponent={<Empty text="No swaps match." />}
      renderItem={({ item: s }) => (
        <List.Item
          title={s.itemTitle || s.itemId}
          description={`@${s.giverName} → @${s.receiverName}\nAsked ${day(s.createdAt)}${
            s.completedAt ? ` · done ${day(s.completedAt)}` : ''
          }`}
          descriptionNumberOfLines={3}
          left={(props) => <List.Icon {...props} icon="swap-horizontal" />}
          right={() => <Chip compact>{s.status}</Chip>}
        />
      )}
    />
  );
}

function Listings({ rows, search }: { rows: AdminItemRow[]; search: string }) {
  const shown = useMemo(
    () => rows.filter((i) => matches(search, i.title, i.ownerName, i.subcategory, i.status)),
    [rows, search],
  );
  return (
    <FlatList
      data={shown}
      keyExtractor={(i) => i.id}
      contentContainerStyle={{ paddingBottom: 24 }}
      ListEmptyComponent={<Empty text="No listings match." />}
      renderItem={({ item: i }) => (
        <List.Item
          title={`${i.title}${i.seed ? '  · demo' : ''}`}
          description={`${i.subcategory} · @${i.ownerName || i.ownerId} · ${day(i.createdAt)}`}
          left={(props) => <List.Icon {...props} icon="hanger" />}
          right={() => <Chip compact>{i.status}</Chip>}
        />
      )}
    />
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Text variant="bodyMedium" style={{ textAlign: 'center', marginTop: 32 }}>
      {text}
    </Text>
  );
}
