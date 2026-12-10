// src/app/settings.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { List, RadioButton, Switch, Text, useTheme } from 'react-native-paper';
import TopBar from '../components/TopBar';

/** Campus spots used in the mock listings. Will come from Firestore later. */
const PICKUP_POINTS = [
  'Library entrance',
  'Students’ Union',
  'Arts Building',
  'Science Building',
  'TSI Building',
  'Sports Centre',
];

/**
 * Placeholder settings. Values are kept in screen state only, so they reset when the app
 * restarts. They'll be saved to the user's profile once they are stored in Firestore.
 */
export default function Settings() {
  const router = useRouter();
  const theme = useTheme();
  const [notify, setNotify] = useState({ requests: true, messages: true, weekly: false });
  const [pickup, setPickup] = useState(PICKUP_POINTS[0]);

  const toggle = (key: keyof typeof notify) => (value: boolean) =>
    setNotify((n) => ({ ...n, [key]: value }));

  const switchRow = (title: string, description: string, key: keyof typeof notify) => (
    <List.Item
      title={title}
      description={description}
      right={() => (
        <Switch value={notify[key]} onValueChange={toggle(key)} accessibilityLabel={title} />
      )}
    />
  );

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Settings" leftIcon="arrow-left" onLeftPress={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <List.Section title="Notifications">
          {switchRow('Swap requests', 'When someone asks for one of your items', 'requests')}
          {switchRow('Messages', 'New messages about a swap', 'messages')}
          {switchRow('Weekly impact summary', 'Your points and CO₂e saved each week', 'weekly')}
        </List.Section>

        <List.Section title="Usual pick-up point">
          <RadioButton.Group value={pickup} onValueChange={setPickup}>
            {PICKUP_POINTS.map((place) => (
              <RadioButton.Item key={place} label={place} value={place} />
            ))}
          </RadioButton.Group>
        </List.Section>

        <List.Section title="Appearance">
          <List.Item
            title="Theme"
            description="Follows your phone’s light or dark setting"
            left={(props) => <List.Icon {...props} icon="theme-light-dark" />}
          />
        </List.Section>

        <Text
          variant="bodySmall"
          style={{ marginHorizontal: 16, color: theme.colors.onSurfaceVariant }}
        >
          Settings aren’t saved yet. They’ll be saved to your account once sign-in is live.
        </Text>
      </ScrollView>
    </View>
  );
}
