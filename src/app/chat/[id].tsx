// src/app/chat/[id].tsx
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Appbar, Avatar, Button, Icon, Text, TextInput, useTheme } from 'react-native-paper';

import { conversations, Message } from '@/lib/messages';

const QUICK_REPLIES = ['Yes all good', 'See you later'];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const convo = conversations.find((c) => c.id === id);

  const [messages, setMessages] = useState<Message[]>(convo?.messages ?? []);
  const [draft, setDraft] = useState('');

  if (!convo) return <Text>Conversation not found</Text>;

  const send = (text: string) => {
    if (!text.trim()) return;
    setMessages((prev) => [...prev, { id: String(Date.now()), kind: 'text', from: 'me', text }]);
    setDraft('');
  };

  const renderMessage = ({ item }: { item: Message }) => {
    if (item.kind === 'collection') {
      return (
        <View style={[styles.bubble, styles.card, { borderColor: theme.colors.outlineVariant }]}>
          <Text>{item.text}</Text>
          <Text style={styles.gap}>Collection details:</Text>
          <View style={styles.row}>
            <Icon source="map-marker-outline" size={20} />
            <Text style={styles.rowText}>{item.location}</Text>
          </View>
          <View style={styles.row}>
            <Icon source="alarm" size={20} />
            <Text style={styles.rowText}>{item.time}</Text>
          </View>
        </View>
      );
    }

    const mine = item.from === 'me';
    return (
      <View style={[styles.messageRow, mine && styles.alignRight]}>
        {!mine && <Avatar.Icon size={32} icon="account" style={styles.avatar} />}
        <View
          style={[
            styles.bubble,
            mine
              ? { backgroundColor: theme.colors.secondaryContainer }
              : { borderWidth: 1, borderColor: theme.colors.outlineVariant },
          ]}
        >
          <Text>{item.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ headerShown: false }} />

      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={convo.username} titleStyle={styles.centered} />
      </Appbar.Header>

      <View style={styles.itemRow}>
        <View style={styles.thumb} />
        <Text variant="titleSmall">{convo.itemName}</Text>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.list}
      />

      <View style={styles.quickReplies}>
        {QUICK_REPLIES.map((r) => (
          <Button key={r} mode="contained-tonal" compact onPress={() => send(r)}>
            {r}
          </Button>
        ))}
      </View>

      <TextInput
        mode="flat"
        placeholder="Write message here..."
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={() => send(draft)}
        right={<TextInput.Icon icon="arrow-right" onPress={() => send(draft)} />}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: 'center' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  thumb: { width: 52, height: 52, borderRadius: 4, backgroundColor: '#D9D9D9' },
  list: { padding: 16, gap: 12 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  alignRight: { justifyContent: 'flex-end' },
  avatar: { marginBottom: 4 },
  bubble: { padding: 14, borderRadius: 12, maxWidth: '75%' },
  card: { borderWidth: 1, alignSelf: 'flex-start' },
  gap: { marginTop: 12, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  rowText: { marginLeft: 8 },
  quickReplies: { alignItems: 'flex-end', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
});
