// src/lib/signup.ts
/**
 * Rules for the Create account screen. Pure functions, so they're unit-tested and the screen
 * only shows the message.
 */

/** Firebase (and Supabase by default) refuse passwords shorter than this. */
export const MIN_PASSWORD_LENGTH = 6;

export interface SignUpDraft {
  email: string;
  password: string;
  confirm: string;
}

/**
 * Checks the Create account form before anything is sent to the server.
 * @returns the first problem to show the student, or null when the form is ready
 */
export function validateSignUp({ email, password, confirm }: SignUpDraft): string | null {
  if (!email.trim()) return 'Enter your student email.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'That email address doesn’t look right.';
  if (!password) return 'Choose a password.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirm) return 'The two passwords don’t match.';
  return null;
}
