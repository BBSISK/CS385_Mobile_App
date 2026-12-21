/// <reference types="jest" />
import { describe, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import StatCard from '../StatCard';

describe('StatCard Component', () => {
  // Test 1: Check the value
  test('displays the correct value', async () => {
    await render(<StatCard value="5000" label="Carbon Credits" />);

    expect(screen.getByText('5000')).toBeTruthy();
  });

  // Test 2: Check the label
  test('displays the correct label', async () => {
    await render(<StatCard value="5000" label="Carbon Credits" />);

    expect(screen.getByText('Carbon Credits')).toBeTruthy();
  });

  // Test 3: Check the optional title
  test('displays the title when provided', async () => {
    await render(<StatCard value="5000" label="Carbon Credits" title="My Impact" />);

    expect(screen.getByText('My Impact')).toBeTruthy();
  });

  // Test 4: Check the unit
  test('displays the correct unit', async () => {
    await render(<StatCard value="24.5" label="CO2e Saved" unit="kg" />);

    expect(screen.getByText('kg')).toBeTruthy();
  });

  // Test 5: Check missing optional properties
  test('works without a title and unit', async () => {
    await render(<StatCard value="100" label="Credits" />);

    expect(screen.getByText('100')).toBeTruthy();
    expect(screen.queryByText('My Impact')).toBeNull();
    expect(screen.queryByText('kg')).toBeNull();
  });

  // Test 6: Check wide card styling
  test('uses a larger font when wide is true', async () => {
    await render(<StatCard value="5000" label="Carbon Credits" wide={true} />);

    expect(StyleSheet.flatten(screen.getByText('5000').props.style)).toMatchObject({
      fontSize: 56,
      lineHeight: 64,
    });
  });
});
