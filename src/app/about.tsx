// src/app/about.tsx
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Avatar, List, Text, useTheme } from 'react-native-paper';
import { useCampusCarbonSummary } from '../api/carbon';
import TopBar from '../components/TopBar';

export default function About() {
  const router = useRouter();
  const theme = useTheme();
  const { data: campus } = useCampusCarbonSummary();
  const version = Constants.expoConfig?.version ?? '—';

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="About" leftIcon="arrow-left" onLeftPress={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
        <View style={{ alignItems: 'center', gap: 8, marginVertical: 8 }}>
          <Avatar.Icon size={72} icon="hanger" />
          <Text variant="headlineSmall">MintedMU</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            Version {version}
          </Text>
        </View>

        <Text variant="bodyLarge">
          A swap marketplace for Maynooth University students. Give away clothes, books and
          electricals you don’t need, pick up ones you will, and earn carbon points for every swap.
        </Text>

        <List.Section title="Campus impact so far">
          <List.Item
            title={`${campus.exchanges} swaps`}
            left={(props) => <List.Icon {...props} icon="swap-horizontal" />}
          />
          <List.Item
            title={`${campus.kgCo2e} kg CO₂e saved`}
            left={(props) => <List.Icon {...props} icon="leaf" />}
          />
        </List.Section>

        <List.Section title="Credits">
          <List.Item
            title="Built for CS385 Mobile App Development"
            description="Maynooth University, 2026–27"
            left={(props) => <List.Icon {...props} icon="school-outline" />}
          />
          <List.Item
            title="Photos"
            description="Unsplash (see docs/image-credits.md)"
            left={(props) => <List.Icon {...props} icon="image-outline" />}
          />
          <List.Item
            title="Carbon data"
            description="UK government factors via Climatiq, and WRAP"
            left={(props) => <List.Icon {...props} icon="leaf-circle-outline" />}
          />
        </List.Section>
      </ScrollView>
    </View>
  );
}
