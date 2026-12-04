import { describe, expect, it } from '@jest/globals';
import { MIN_PASSWORD_LENGTH, validateSignUp } from '../signup';

const ok = { email: 'a.student@mumail.ie', password: 'secret123', confirm: 'secret123' };

describe('validateSignUp', () => {
  it('accepts a complete form', () => {
    expect(validateSignUp(ok)).toBeNull();
  });

  it('asks for the email first', () => {
    expect(validateSignUp({ ...ok, email: '  ' })).toBe('Enter your student email.');
  });

  it('rejects an email without an @ and a dot', () => {
    expect(validateSignUp({ ...ok, email: 'a.student' })).toBe(
      'That email address doesn’t look right.',
    );
  });

  it('asks for a password', () => {
    expect(validateSignUp({ ...ok, password: '', confirm: '' })).toBe('Choose a password.');
  });

  it(`needs at least ${MIN_PASSWORD_LENGTH} characters`, () => {
    expect(validateSignUp({ ...ok, password: '12345', confirm: '12345' })).toBe(
      'Use a password of at least 6 characters.',
    );
    expect(validateSignUp({ ...ok, password: '123456', confirm: '123456' })).toBeNull();
  });

  it('needs the two passwords to match', () => {
    expect(validateSignUp({ ...ok, confirm: 'secret124' })).toBe('The two passwords don’t match.');
  });
});
