import { describe, expect, jest, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import ReviewRow from '../ReviewRow';

jest.mock('../StarRating', () => {
  const { Text } = require('react-native');

  return function MockStarRating({ rating }: { rating: number }) {
    return <Text>Rating: {rating}</Text>;
  };
});

describe('ReviewRow Component', () => {
  const review = {
    user: 'Aisha',
    time: '2 hours ago',
    rating: 4.5,
    comment: 'Very helpful student',
  };

  test('displays reviewer name', async () => {
    await render(<ReviewRow review={review} />);

    expect(screen.getByText('Aisha')).toBeTruthy();
  });

  test('displays review time', async () => {
    await render(<ReviewRow review={review} />);

    expect(screen.getByText('2 hours ago')).toBeTruthy();
  });

  test('displays review comment', async () => {
    await render(<ReviewRow review={review} />);

    expect(screen.getByText('Very helpful student')).toBeTruthy();
  });

  test('passes the correct rating', async () => {
    await render(<ReviewRow review={review} />);

    expect(screen.getByText('Rating: 4.5')).toBeTruthy();
  });

  test('handles a zero rating', async () => {
    await render(<ReviewRow review={{ ...review, rating: 0 }} />);

    expect(screen.getByText('Rating: 0')).toBeTruthy();
  });
});
