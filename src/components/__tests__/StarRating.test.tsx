/// <reference types="jest" />
import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import StarRating from '../StarRating';
// Replace icons with text so we can count them during testing
jest.mock('react-native-paper', () => {
  const { Text } = require('react-native');

  return {
    useTheme: () => ({
      colors: {
        primary: 'green',
        outlineVariant: 'grey',
      },
    }),

    Icon: ({ source, size, color }: { source: string; size: number; color: string }) => (
      <Text style={{ fontSize: size, color }}>{source}</Text>
    ),
  };
});

describe('StarRating Component', () => {
  // Test 1: Minimum rating
  test('displays five empty stars for rating 0', async () => {
    await render(<StarRating rating={0} />);

    expect(screen.getAllByText('star-outline')).toHaveLength(5);
  });

  // Test 2: One star
  test('displays one full star for rating 1', async () => {
    await render(<StarRating rating={1} />);

    expect(screen.getAllByText('star')).toHaveLength(1);
    expect(screen.getAllByText('star-outline')).toHaveLength(4);
  });

  // Test 3: Normal rating
  test('displays three full stars for rating 3', async () => {
    await render(<StarRating rating={3} />);

    expect(screen.getAllByText('star')).toHaveLength(3);
    expect(screen.getAllByText('star-outline')).toHaveLength(2);
  });

  // Test 4: Maximum rating
  test('displays five full stars for rating 5', async () => {
    await render(<StarRating rating={5} />);

    expect(screen.getAllByText('star')).toHaveLength(5);
    expect(screen.queryByText('star-outline')).toBeNull();
  });

  // Test 5: Half-star rating
  test('displays a half star for rating 3.5', async () => {
    await render(<StarRating rating={3.5} />);

    expect(screen.getAllByText('star')).toHaveLength(3);
    expect(screen.getAllByText('star-half-full')).toHaveLength(1);
    expect(screen.getAllByText('star-outline')).toHaveLength(1);
  });

  // Test 6: Below the rounding boundary
  test('rounds 3.24 down to 3', async () => {
    await render(<StarRating rating={3.24} />);

    expect(screen.getAllByText('star')).toHaveLength(3);
    expect(screen.queryByText('star-half-full')).toBeNull();
  });

  // Test 7: At the rounding boundary
  test('rounds 3.25 up to 3.5', async () => {
    await render(<StarRating rating={3.25} />);

    expect(screen.getAllByText('star')).toHaveLength(3);
    expect(screen.getByText('star-half-full')).toBeTruthy();
  });

  // Test 8: Rounding to the next full star
  test('rounds 3.75 up to 4', async () => {
    await render(<StarRating rating={3.75} />);

    expect(screen.getAllByText('star')).toHaveLength(4);
    expect(screen.getAllByText('star-outline')).toHaveLength(1);
  });

  // Test 9: Default size
  test('uses the default size of 12', async () => {
    await render(<StarRating rating={1} />);

    expect(StyleSheet.flatten(screen.getByText('star').props.style)).toMatchObject({
      fontSize: 12,
    });
  });

  // Test 10: Custom size
  test('uses the provided custom size', async () => {
    await render(<StarRating rating={1} size={24} />);

    expect(StyleSheet.flatten(screen.getByText('star').props.style)).toMatchObject({
      fontSize: 24,
    });
  });

  // Test 11: Star colours
  test('uses correct colours for filled and empty stars', async () => {
    await render(<StarRating rating={3.5} />);
    expect(StyleSheet.flatten(screen.getAllByText('star')[0].props.style)).toMatchObject({
      color: 'green',
    });

    expect(StyleSheet.flatten(screen.getByText('star-half-full').props.style)).toMatchObject({
      color: 'green',
    });

    expect(StyleSheet.flatten(screen.getByText('star-outline').props.style)).toMatchObject({
      color: 'grey',
    });
  });
});
