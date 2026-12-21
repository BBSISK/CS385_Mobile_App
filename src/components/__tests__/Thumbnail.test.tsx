import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Thumbnail from '../Thumbnail';

jest.mock('react-native-paper', () => {
  const { Text } = require('react-native');

  return {
    useTheme: () => ({
      colors: {
        primary: 'green',
        primaryContainer: 'lightgreen',
        surfaceVariant: 'grey',
      },
    }),

    Icon: ({ source, size, color }: { source: string; size: number; color: string }) => (
      <Text style={{ fontSize: size, color }}>{source}</Text>
    ),
  };
});

describe('Thumbnail Component', () => {
  test('displays the account icon', async () => {
    await render(<Thumbnail />);

    expect(screen.getByText('account-outline')).toBeTruthy();
  });

  test('uses the correct icon size', async () => {
    await render(<Thumbnail />);

    expect(StyleSheet.flatten(screen.getByText('account-outline').props.style)).toMatchObject({
      fontSize: 14,
    });
  });

  test('uses the primary theme colour', async () => {
    await render(<Thumbnail />);

    expect(StyleSheet.flatten(screen.getByText('account-outline').props.style)).toMatchObject({
      color: 'green',
    });
  });
});
