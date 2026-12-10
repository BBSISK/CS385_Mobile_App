// src/app/carbon-info.tsx
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Card, DataTable, Text, useTheme } from 'react-native-paper';
import { ExternalLink } from '../components/external-link';
import LiveFactorCard from '../components/LiveFactorCard';
import TopBar from '../components/TopBar';
import {
  CARBON_FACTORS,
  CLOTHING_FACTOR_SOURCE,
  DEPARTMENTS,
  DISPLACEMENT_RATE,
  estimateImpact,
  MATERIAL_FACTOR_SOURCE,
  MATERIAL_FACTORS,
  MaterialFactorName,
  POINTS_PER_KG,
  TYPES_BY_DEPARTMENT,
} from '../lib/carbon';

const round2 = (n: number) => Math.round(n * 100) / 100;

const WRAP_URL =
  'https://www.wrap.ngo/media-centre/press-releases/fast-fashion-could-be-left-peg-preloved-and-repair-displace-new-sales';

/** Plain-language explainer for the carbon calculator. Every number comes from lib/carbon. */
export default function CarbonInfo() {
  const router = useRouter();
  const theme = useTheme();
  const muted = { color: theme.colors.onSurfaceVariant };

  const steps = [
    {
      title: 'Typical weight',
      body: 'Each type of item has a typical weight, for example 0.25 kg for a top.',
    },
    {
      title: 'kg CO₂e per kg of material',
      body:
        'Making 1 kg of a new product releases CO₂e. We use the UK government figure for what ' +
        'the item is mostly made of (see the list below).',
    },
    {
      title: `× ${DISPLACEMENT_RATE}`,
      body: `Not every swap replaces a new purchase. Research by WRAP found ${
        Math.round(DISPLACEMENT_RATE * 1000) / 10
      }% of second-hand clothes do, so we only count that share. There's no published figure for books or electricals yet, so we assume the same.`,
    },
    {
      title: `× ${POINTS_PER_KG} = points`,
      body: `Every 1 kg CO₂e saved earns ${POINTS_PER_KG} points, rounded to the nearest point.`,
    },
  ];

  return (
    <View style={{ flex: 1 }}>
      <TopBar title="Carbon credits" leftIcon="arrow-left" onLeftPress={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16 }}>
        <Text variant="headlineSmall">How carbon credits work</Text>
        <Text variant="bodyLarge">
          When you swap an item instead of someone buying it new, you avoid the emissions from
          making a new one. We estimate that saving and turn it into points.
        </Text>

        <Card mode="contained">
          <Card.Content style={{ gap: 4 }}>
            <Text variant="titleMedium">The formula</Text>
            <Text variant="bodyLarge">
              kg CO₂e saved = weight × material factor × {DISPLACEMENT_RATE}
            </Text>
            <Text variant="bodyLarge">points = kg CO₂e saved × {POINTS_PER_KG}</Text>
          </Card.Content>
        </Card>

        {steps.map((step, i) => (
          <View key={step.title} style={{ flexDirection: 'row', gap: 12 }}>
            <Text variant="titleMedium" style={{ width: 20, color: theme.colors.primary }}>
              {i + 1}
            </Text>
            <View style={{ flex: 1 }}>
              <Text variant="titleSmall">{step.title}</Text>
              <Text variant="bodyMedium" style={muted}>
                {step.body}
              </Text>
            </View>
          </View>
        ))}

        <Text variant="titleMedium" style={{ marginTop: 8 }}>
          Material factors (kg CO₂e per kg)
        </Text>
        {(Object.keys(MATERIAL_FACTORS) as MaterialFactorName[]).map((name) => (
          <View key={name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="bodyMedium">{name}</Text>
            <Text variant="bodyMedium">{round2(MATERIAL_FACTORS[name])}</Text>
          </View>
        ))}

        <LiveFactorCard />

        <Text variant="titleMedium" style={{ marginTop: 8 }}>
          Points for each type of item
        </Text>
        {DEPARTMENTS.map((department) => (
          <DataTable key={department}>
            <DataTable.Header>
              <DataTable.Title>{department}</DataTable.Title>
              <DataTable.Title numeric>Weight</DataTable.Title>
              <DataTable.Title numeric>CO₂e saved</DataTable.Title>
              <DataTable.Title numeric>Points</DataTable.Title>
            </DataTable.Header>
            {TYPES_BY_DEPARTMENT[department].map((type) => {
              const impact = estimateImpact(type)!;
              return (
                <DataTable.Row key={type}>
                  <DataTable.Cell>{type}</DataTable.Cell>
                  <DataTable.Cell numeric>{CARBON_FACTORS[type].weightKg} kg</DataTable.Cell>
                  <DataTable.Cell numeric>{impact.kgCo2e} kg</DataTable.Cell>
                  <DataTable.Cell numeric>{impact.points}</DataTable.Cell>
                </DataTable.Row>
              );
            })}
          </DataTable>
        ))}

        <Text variant="titleMedium">Who gets the points</Text>
        <Text variant="bodyMedium">
          Both people in a completed swap get the points: the giver and the receiver. Points are
          only added once per swap, even if “Confirm” is tapped twice.
        </Text>

        <Text variant="titleMedium">Why the numbers are on the low side</Text>
        <Text variant="bodyMedium">
          The UK factors only cover making the materials. They leave out shipping, shops and (for
          clothes) washing, so the real saving is usually bigger. Books use the figure for paper,
          which leaves out printing. We would rather under-claim than over-claim.
        </Text>

        <Text variant="titleMedium">Sources</Text>
        <Text variant="bodySmall" style={muted}>
          Clothing factor: {CLOTHING_FACTOR_SOURCE.dataset}, via {CLOTHING_FACTOR_SOURCE.provider}.
        </Text>
        <Text variant="bodySmall" style={muted}>
          Electrical and paper factors: {MATERIAL_FACTOR_SOURCE.dataset},{' '}
          {MATERIAL_FACTOR_SOURCE.table}. Item weights are typical weights (our estimates).
        </Text>
        <ExternalLink href={WRAP_URL}>
          <Text variant="bodySmall" style={{ color: theme.colors.primary }}>
            Displacement rate: WRAP research on second-hand clothing
          </Text>
        </ExternalLink>
      </ScrollView>
    </View>
  );
}
