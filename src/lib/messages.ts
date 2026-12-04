// src/lib/messages.ts
export type Message =
  | { id: string; kind: 'text'; from: 'me' | 'them'; text: string }
  | { id: string; kind: 'collection'; text: string; location: string; time: string };

export type Conversation = {
  id: string;
  username: string;
  itemName: string;
  timeAgo: string;
  messages: Message[];
};

export const conversations: Conversation[] = [
  {
    id: '1',
    username: 'randomuser99',
    itemName: 'Item name',
    timeAgo: '12 minutes ago',
    messages: [
      {
        id: 'm1',
        kind: 'collection',
        text: 'You have accepted @randomusers request!',
        location: 'TSI Building, Main Entrance',
        time: '10:15am Thu 12th Nov 26',
      },
      {
        id: 'm2',
        kind: 'text',
        from: 'them',
        text: 'Thanks for accepting! All good to meet later this morning?',
      },
    ],
  },
  {
    id: '2',
    username: 'anotheruser03',
    itemName: 'Item name',
    timeAgo: '37 minutes ago',
    messages: [
      { id: 'm1', kind: 'text', from: 'them', text: 'Left you positive feedback. Thanks!' },
    ],
  },
];

export const lastMessage = (c: Conversation) => {
  const m = c.messages[c.messages.length - 1];
  return m.text;
};
