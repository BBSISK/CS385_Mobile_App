// src/app/help.tsx
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Button, List, Text, useTheme } from 'react-native-paper';
import TopBar from '../components/TopBar';

const FAQS = [
  {
    q: 'How do I list an item?',
    a: 'Tap List in the bottom bar, add a photo, choose what you’re listing (Clothes, Accessories, Electrical or Books) and the type of item, then a pick-up point. You’ll see how many points it’s worth before you post it.',
  },
  {
    q: 'What can I list?',
    a: 'Clothes, accessories (bags, scarves, hats, belts), electricals (laptops, phones, kitchen appliances, lamps, mini fridges…) and books. Pick the heading first, then the type of item.',
  },
  {
    q: 'How do I create an account?',
    a: 'On the login screen, tap “Create an account”. Enter your student email, choose a password of at least 6 characters, type it again to confirm, then tap “Create account”.',
  },
  {
    q: 'I forgot my password',
    a: 'On the login screen, type your student email and tap “Forgot password?”. We’ll email you a link to choose a new one. Check your junk folder if it doesn’t arrive.',
  },
  {
    q: 'How does a swap work?',
    a: 'Someone requests your item, you agree a time at a campus pick-up point, and you both confirm when the item has been handed over.',
  },
  {
    q: 'When do I get my points?',
    a: 'When both of you confirm the swap. The giver and the receiver each get the points.',
  },
  {
    q: 'Can I spend my points?',
    a: 'Not yet. Points show the CO₂e you’ve helped save. Rewards are something we’d like to add.',
  },
];

export default function Help() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Help & FAQ" leftIcon="arrow-left" onLeftPress={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <List.AccordionGroup>
          {FAQS.map((faq, i) => (
            <List.Accordion key={faq.q} id={String(i)} title={faq.q} titleNumberOfLines={2}>
              <Text variant="bodyMedium" style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                {faq.a}
              </Text>
            </List.Accordion>
          ))}
        </List.AccordionGroup>

        <View style={{ padding: 16, gap: 8 }}>
          <Text variant="titleMedium">Want the detail on points?</Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            See exactly how each item’s carbon saving is worked out.
          </Text>
          <Button
            mode="contained-tonal"
            icon="leaf"
            onPress={() => router.navigate('/carbon-info')}
            style={{ alignSelf: 'flex-start' }}
          >
            How carbon credits work
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}
