// src/components/LiveFactorCard.tsx
import { View } from 'react-native';
import { ActivityIndicator, Button, Card, Text, useTheme } from 'react-native-paper';
import { useLiveClothingFactor } from '../api/carbon';
import { CLOTHING_KG_CO2E_PER_KG } from '../lib/carbon';

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * "Live check" card on the How carbon credits work screen. Asks the Climatiq API (through our
 * Cloud Function) for today's official clothing factor and compares it with the 22.31 that
 * the app's points use. Shows a spinner while waiting, and a Retry button if it fails.
 */
export default function LiveFactorCard() {
  const theme = useTheme();
  const muted = { color: theme.colors.onSurfaceVariant };
  const { data, loading, error, refresh } = useLiveClothingFactor();

  // Only call it a match if it agrees to 2 decimal places, as shown on screen.
  const matches = data ? round2(data.kgCo2ePerKg) === round2(CLOTHING_KG_CO2E_PER_KG) : false;

  return (
    <Card mode="outlined" testID="live-factor-card">
      <Card.Content style={{ gap: 6 }}>
        <Text variant="titleMedium">Live check: clothing factor</Text>

        {loading ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <ActivityIndicator size="small" />
            <Text variant="bodyMedium">Asking Climatiq…</Text>
          </View>
        ) : error ? (
          <>
            <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
              {error.message}
            </Text>
            <Text variant="bodySmall" style={muted}>
              Points still use our fixed figure of {CLOTHING_KG_CO2E_PER_KG} kg CO₂e per kg.
            </Text>
            <Button mode="text" onPress={refresh} style={{ alignSelf: 'flex-start' }}>
              Retry
            </Button>
          </>
        ) : data ? (
          <>
            <Text variant="headlineSmall">{round2(data.kgCo2ePerKg)} kg CO₂e per kg</Text>
            {data.provider === 'Climatiq' ? (
              <Text variant="bodyMedium">
                From the Climatiq API
                {data.source ? `, ${data.source}` : ''}
                {data.year ? ` ${data.year}` : ''}
                {data.fetchedAt
                  ? `, checked ${new Date(data.fetchedAt).toLocaleDateString('en-IE')}`
                  : ''}
                .
                {data.fallbackReason
                  ? ` Climatiq didn’t answer just now (${data.fallbackReason}), so this is its last answer.`
                  : ''}
              </Text>
            ) : data.fallbackReason ? (
              <Text variant="bodyMedium">
                Climatiq didn’t answer ({data.fallbackReason}), so this is the figure built into the
                app.
              </Text>
            ) : (
              <Text variant="bodyMedium">
                Demo mode: Climatiq isn’t connected, so this is the figure built into the app.
              </Text>
            )}
            <Text variant="bodySmall" style={muted}>
              {matches
                ? 'This matches the figure our points use.'
                : `Our points use ${CLOTHING_KG_CO2E_PER_KG}, fixed for this term so nobody’s points change after a swap.`}
            </Text>
          </>
        ) : null}
      </Card.Content>
    </Card>
  );
}
