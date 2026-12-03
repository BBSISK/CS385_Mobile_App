// src/app/profile.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, ScrollView, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useAuth } from '../api/auth';
import { useCarbonSummary } from '../api/carbon';
import NotificationRow from '../components/NotificationRow';
import ReviewRow from '../components/ReviewRow';
import StarRating from '../components/StarRating';
import StatCard from '../components/StatCard';
import TopBar from '../components/TopBar';
import TopTabs from '../components/TopTabs';
import { notifications, reviews, user } from '../constants/mockData';

const sections = ['Dashboard', 'Reviews', 'Notifications'];

export default function Profile() {
  const theme = useTheme();
  const router = useRouter();
  // The section lives in the URL (?section=Reviews) so the side menu can open a specific tab.
  const params = useLocalSearchParams<{ section?: string }>();
  const section =
    params.section && sections.includes(params.section) ? params.section : 'Dashboard';
  const setSection = (next: string) => router.setParams({ section: next });
  // Carbon totals come from the data layer (mock ledger now, Supabase later).
  const { user: me } = useAuth();
  const { data: carbon } = useCarbonSummary(me?.id ?? '');

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Profile" leftIcon="menu" showAvatar />
      <TopTabs tabs={sections} active={section} onSelect={setSection} />

      {section === 'Dashboard' && (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
          <Text variant="headlineSmall" style={{ marginBottom: 8 }}>
            Hello, @{me?.username}
          </Text>

          <Text
            variant="titleLarge"
            style={{
              color: theme.colors.primary,
              fontWeight: 'bold',
              marginBottom: 8,
            }}
          >
            🌱 My Environmental Impact
          </Text>

          <Text
            variant="bodyMedium"
            style={{
              color: theme.colors.onSurfaceVariant,
              marginBottom: 20,
            }}
          >
            See how your clothing exchanges are helping create a greener Maynooth University.
          </Text>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              rowGap: 16,
            }}
          >
            <View
              style={{
                width: '100%',
                backgroundColor: '#E4F3E8',
                borderRadius: 20,
                padding: 24,
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <Text variant="headlineMedium">🌿</Text>

              <Text
                variant="headlineLarge"
                style={{
                  color: '#21613F',
                  fontWeight: 'bold',
                  marginTop: 8,
                }}
              >
                {carbon.points.toLocaleString()}
              </Text>

              <Text
                variant="titleMedium"
                style={{
                  color: '#21613F',
                  fontWeight: 'bold',
                }}
              >
                Carbon Points Earned
              </Text>

              <Text
                variant="bodySmall"
                style={{
                  color: '#527663',
                  textAlign: 'center',
                  marginTop: 8,
                }}
              >
                Every completed swap helps reduce waste. Keep exchanging to earn more points!
              </Text>
            </View>
            <StatCard value={String(carbon.itemsGiven)} label="Items Donated" />
            <StatCard value={user.reviewAverage.toFixed(1)} label="Review Average" />
            <StatCard value={String(carbon.kgCo2e)} unit="kg CO₂e" label="Saved from environment" />
          </View>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              padding: 24,
              marginTop: 24,
            }}
          >
            <Text
              variant="titleLarge"
              style={{
                color: '#21613F',
                fontWeight: 'bold',
                marginBottom: 12,
              }}
            >
              🏆 Next Achievement
            </Text>

            <Text variant="bodyLarge">{carbon.points.toLocaleString()} / 1,000 points</Text>

            <View
              style={{
                height: 14,
                backgroundColor: '#E0E0E0',
                borderRadius: 10,
                marginTop: 14,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  height: '100%',
                  width: `${Math.min((carbon.points / 1000) * 100, 100)}%`,
                  backgroundColor: '#21613F',
                  borderRadius: 10,
                }}
              />
            </View>

            <Text
              variant="bodyMedium"
              style={{
                marginTop: 12,
                color: '#527663',
              }}
            >
              {carbon.points >= 1000
                ? '🎉 Congratulations! You reached 1,000 points!'
                : `Only ${1000 - carbon.points} more points to your next achievement!`}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              padding: 24,
              marginTop: 20,
            }}
          >
            <Text
              variant="titleLarge"
              style={{
                color: '#21613F',
                fontWeight: 'bold',
                marginBottom: 16,
              }}
            >
              🏅 My Eco Achievements
            </Text>

            {[
              { name: 'Eco Starter', points: 100, icon: '🌱' },
              { name: 'Green Hero', points: 500, icon: '🌿' },
              { name: 'Eco Champion', points: 1000, icon: '🏆' },
            ].map((badge) => {
              const unlocked = carbon.points >= badge.points;

              return (
                <View
                  key={badge.name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    opacity: unlocked ? 1 : 0.4,
                  }}
                >
                  <Text style={{ fontSize: 30, marginRight: 14 }}>{badge.icon}</Text>

                  <View style={{ flex: 1 }}>
                    <Text variant="titleMedium">{badge.name}</Text>
                    <Text variant="bodySmall">Unlock at {badge.points} carbon points</Text>
                  </View>

                  <Text variant="bodySmall">{unlocked ? '✅ Unlocked' : '🔒 Locked'}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {section === 'Reviews' && (
        <FlatList
          data={reviews}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <ReviewRow review={item} />}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={
            <View style={{ alignItems: 'center', paddingVertical: 20 }}>
              <Text style={{ fontSize: 48, lineHeight: 56 }}>{user.reviewAverage.toFixed(1)}</Text>
              <View style={{ marginTop: 4 }}>
                <StarRating rating={user.reviewAverage} size={24} />
              </View>
              <Text
                variant="bodySmall"
                style={{ marginTop: 4, color: theme.colors.onSurfaceVariant }}
              >
                ({user.reviewCount})
              </Text>
            </View>
          }
        />
      )}

      {section === 'Notifications' && (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <NotificationRow
              notification={item}
              onPress={item.type === 'request' ? () => router.push('/wardrobe') : undefined}
            />
          )}
        />
      )}
    </View>
  );
}
