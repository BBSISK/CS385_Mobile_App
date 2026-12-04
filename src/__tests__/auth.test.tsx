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

  it('asks for the email before sending a password reset', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.press(screen.getByText('Forgot password?'));

    expect(screen.getByText(/Enter your student email above/)).toBeTruthy();
  });

  it('sends a password reset link without needing the password', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'a.student@mumail.ie');
    await fireEvent.press(screen.getByText('Forgot password?'));

    expect(
      await screen.findByText(/If there’s an account for a.student@mumail.ie, we’ve emailed/),
    ).toBeTruthy();
    expect(screen).toHavePathname('/login');
    expect(mockBackend.auth.currentUser()).toBeNull();
  });

  it('shows the error when the reset email address is wrong', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'not-an-email');
    await fireEvent.press(screen.getByText('Forgot password?'));

    expect(await screen.findByText('That email address doesn’t look right.')).toBeTruthy();
  });

  it('opens a separate Create account screen, keeping the email typed so far', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/login' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'new.student@mumail.ie');
    await fireEvent.press(screen.getByText('Create an account'));

    expect(await screen.findByText('Create your account')).toBeTruthy();
    expect(screen).toHavePathname('/signup');
    expect(screen.getByLabelText('Student email').props.value).toBe('new.student@mumail.ie');
  });

  it('stays on Create account when signed out, and goes back to Log in', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/signup' });

    expect(await screen.findByText('Create your account')).toBeTruthy();
    await fireEvent.press(screen.getByText('Already have an account? Log in'));

    expect(await screen.findByText('Welcome back')).toBeTruthy();
    expect(screen).toHavePathname('/login');
  });

  it('checks the passwords match before creating the account', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/signup' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'new.student@mumail.ie');
    await fireEvent.changeText(screen.getByLabelText('Choose a password'), 'secret123');
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'secret999');
    await fireEvent.press(screen.getByText('Create account'));

    expect(screen.getByText('The two passwords don’t match.')).toBeTruthy();
    expect(mockBackend.auth.currentUser()).toBeNull();
  });

  it('creates the account and opens Home', async () => {
    await mockBackend.auth.signOut();
    await renderRouter(APP_DIR, { initialUrl: '/signup' });

    await fireEvent.changeText(screen.getByLabelText('Student email'), 'new.student@mumail.ie');
    await fireEvent.changeText(screen.getByLabelText('Choose a password'), 'secret123');
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'secret123');
    await fireEvent.press(screen.getByText('Create account'));

    expect(await screen.findByText('Denim jacket', {}, { timeout: 4000 })).toBeTruthy();
    expect(screen).toHavePathname('/');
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
