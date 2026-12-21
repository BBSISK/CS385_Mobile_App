import { describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TransactionRow from '../TransactionRow';

describe('TransactionRow Component', () => {
  const transaction = {
    recipient: 'Ahmed',
    itemName: 'Java Book',
    date: '14 December 2026',
    feedback: false,
  };

  test('displays recipient name', async () => {
    await render(<TransactionRow transaction={transaction} />);

    expect(screen.getByText('You donated to Ahmed')).toBeTruthy();
  });

  test('displays donated item', async () => {
    await render(<TransactionRow transaction={transaction} />);

    expect(screen.getByText('Item: Java Book')).toBeTruthy();
  });

  test('displays transaction date', async () => {
    await render(<TransactionRow transaction={transaction} />);

    expect(screen.getByText('Date: 14 December 2026')).toBeTruthy();
  });

  test('displays Leave Review when feedback is missing', async () => {
    await render(<TransactionRow transaction={transaction} />);

    expect(screen.getByText('Leave Review')).toBeTruthy();
    expect(screen.queryByText('Positive feedback received!')).toBeNull();
  });

  test('displays positive feedback when received', async () => {
    await render(<TransactionRow transaction={{ ...transaction, feedback: true }} />);

    expect(screen.getByText('Positive feedback received!')).toBeTruthy();
  });

  test('hides review button after feedback', async () => {
    await render(<TransactionRow transaction={{ ...transaction, feedback: true }} />);

    expect(screen.queryByText('Leave Review')).toBeNull();
  });

  test('calls onReview when button is pressed', async () => {
    const onReview = jest.fn();

    await render(<TransactionRow transaction={transaction} onReview={onReview} />);

    await fireEvent.press(screen.getByText('Leave Review'));

    expect(onReview).toHaveBeenCalledTimes(1);
  });
});
