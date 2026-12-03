// src/components/SwapCard.tsx
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Divider, HelperText, Text, useTheme } from 'react-native-paper';
import { cancelSwap, confirmHandOver, respondToSwap, type Swap } from '../api/swaps';
import { estimateImpact } from '../lib/carbon';
import { otherPerson, roleIn, waitingForOther } from '../lib/swaps';
import ItemImage from './ItemImage';

type Props = {
  swap: Swap;
  /** The signed-in student. */
  userId: string;
  /** Opens the item, e.g. from Wardrobe. Leave out on Item detail itself. */
  onOpenItem?: () => void;
};

/** One swap with the next step for this student: accept, confirm the hand-over, or wait. */
export default function SwapCard({ swap, userId, onOpenItem }: Props) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const role = roleIn(swap, userId);
  const other = `@${otherPerson(swap, userId)}`;
  const points = estimateImpact(swap.subcategory)?.points ?? 0;
  const muted = { color: theme.colors.onSurfaceVariant };

  const act = (step: () => Promise<unknown>) => async () => {
    setBusy(true);
    setError(null);
    try {
      await step();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const heading =
    role === 'giver' ? `${other} wants your ${swap.itemTitle}` : `${swap.itemTitle} from ${other}`;

  let status: string;
  let actions: React.ReactNode = null;
  switch (swap.status) {
    case 'requested':
      if (role === 'giver') {
        status = 'New request';
        actions = (
          <>
            <Button
              mode="contained"
              compact
              disabled={busy}
              onPress={act(() => respondToSwap(swap, true))}
            >
              Accept
            </Button>
            <Button
              mode="outlined"
              compact
              disabled={busy}
              onPress={act(() => respondToSwap(swap, false))}
            >
              Decline
            </Button>
          </>
        );
      } else {
        status = `Waiting for ${other} to reply`;
        actions = (
          <Button mode="text" compact disabled={busy} onPress={act(() => cancelSwap(swap))}>
            Cancel request
          </Button>
        );
      }
      break;
    case 'accepted':
      if (waitingForOther(swap, userId)) {
        status = `You’ve confirmed. Waiting for ${other} to confirm.`;
      } else {
        status = 'Meet up, hand over the item, then confirm';
        actions = (
          <>
            <Button
              mode="contained"
              compact
              icon="handshake-outline"
              disabled={busy}
              onPress={act(() => confirmHandOver(swap))}
            >
              Confirm hand-over
            </Button>
            <Button mode="text" compact disabled={busy} onPress={act(() => cancelSwap(swap))}>
              Cancel
            </Button>
          </>
        );
      }
      break;
    case 'completed':
      status = `Swapped · you both earned ${points} points`;
      break;
    case 'declined':
      status = role === 'giver' ? 'You declined' : `${other} declined`;
      break;
    default:
      status = 'Cancelled';
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', padding: 16, gap: 16 }}>
        <Pressable
          onPress={onOpenItem}
          disabled={!onOpenItem}
          accessibilityRole={onOpenItem ? 'button' : undefined}
          accessibilityLabel={onOpenItem ? `Open ${swap.itemTitle}` : undefined}
          style={{
            width: 64,
            height: 64,
            borderRadius: 12,
            overflow: 'hidden',
            backgroundColor: theme.colors.secondaryContainer,
          }}
        >
          <ItemImage uri={swap.itemImage} label={swap.itemTitle} iconSize={28} />
        </Pressable>

        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="titleSmall">{heading}</Text>
          <Text variant="bodySmall" style={muted}>
            Pick up: {swap.pickup}
          </Text>
          <Text variant="bodyMedium" style={{ marginTop: 4 }}>
            {status}
          </Text>
          {actions && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {actions}
            </View>
          )}
          {error && (
            <HelperText type="error" padding="none">
              {error}
            </HelperText>
          )}
        </View>
      </View>
      <Divider />
    </View>
  );
}
