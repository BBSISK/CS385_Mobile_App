// src/components/ConversationList.tsx
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Avatar, Divider, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { conversations, lastMessage } from '../lib/messages';

// Tweak these to fine-tune against Figma
const SIDE_PADDING = 24;
const THUMB_WIDTH = 48;
const THUMB_HEIGHT = 56;
const THUMB_GAP = 20;

export default function ConversationList() {
  const router = useRouter();
  const theme = useTheme();

  return (
    <FlatList
      style={{ backgroundColor: '#FFFFFF' }} // Figma uses white; remove to use your theme background
      data={conversations}
      keyExtractor={(c) => c.id}
      ItemSeparatorComponent={Divider}
      renderItem={({ item }) => (
        <TouchableRipple
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}
        >
          <View style={styles.row}>
            {/* Item photo placeholder with the user badge on its corner */}
            <View style={styles.thumbWrap}>
              <View style={styles.thumb} />
              <Avatar.Icon
                size={28}
                icon="account-outline"
                color={theme.colors.primary}
                style={[styles.badge, { backgroundColor: theme.colors.primaryContainer }]}
              />
            </View>

            <View style={styles.body}>
              <View style={styles.header}>
                <Text variant="titleSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.username}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                  {item.timeAgo}
                </Text>
              </View>
              <Text variant="bodyMedium" numberOfLines={1}>
                {lastMessage(item)}
              </Text>
            </View>
          </View>
        </TouchableRipple>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: SIDE_PADDING,
  },
  thumbWrap: {
    width: THUMB_WIDTH,
    height: THUMB_HEIGHT,
  },
  thumb: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: '#D9D9D9',
  },
  badge: {
    position: 'absolute',
    right: -8,
    bottom: -8,
  },
  body: {
    flex: 1,
    marginLeft: THUMB_GAP,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
});
