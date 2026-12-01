import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { mockBackend } from '../backend/mock';

const APP_DIR = './src/app';

describe('signing in and out', () => {
  it('sends a signed-out student to the login screen', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/browse' });

    expect(await screen.findByText('Welcome back', {}, { timeout: 4000 })).toBeTruthy();
    expect(screen).toHavePathname('/login');
  });

  it('says when it is running on demo data', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    expect(screen.getByText(/Demo mode: there are no real accounts/)).toBeTruthy();
  });

  it('asks for details when the form is empty', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.press(screen.getByText('Log in'));

    expect(screen.getByText('Please enter your email and password.')).toBeTruthy();
    expect(screen).toHavePathname('/login');
  });

  it('logs in and opens Home', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'a.student@mumail.ie');
    await fireEvent.changeText(screen.getByLabelText('Password'), 'secret123');
    await fireEvent.press(screen.getByText('Log in'));

    expect(await screen.findByText('Denim jacket', {}, { timeout: 4000 })).toBeTruthy();
    expect(screen).toHavePathname('/');
  });

  it('signs out from the side menu', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/' });

    await fireEvent.press(screen.getByLabelText('Open menu'));
    await fireEvent.press(screen.getByText('Sign out'));

    expect(await screen.findByText('Welcome back', {}, { timeout: 4000 })).toBeTruthy();
    expect(mockBackend.auth.currentUser()).toBeNull();
  });
});
