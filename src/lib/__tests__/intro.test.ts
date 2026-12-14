import { describe, expect, it } from '@jest/globals';
import { shouldShowIntro } from '../intro';

describe('shouldShowIntro', () => {
  it('shows the intro to a new visitor', () => {
    expect(shouldShowIntro('', false)).toBe(true);
  });

  it('hides it once this browser has seen it', () => {
    expect(shouldShowIntro('', true)).toBe(false);
  });

  it('?intro=1 always shows it, even after it was seen', () => {
    expect(shouldShowIntro('?intro=1', true)).toBe(true);
  });

  it('?intro=0 never shows it, even for a new visitor', () => {
    expect(shouldShowIntro('?intro=0', false)).toBe(false);
  });

  it('ignores other query parameters', () => {
    expect(shouldShowIntro('?section=My%20items', false)).toBe(true);
    expect(shouldShowIntro('?section=My%20items', true)).toBe(false);
  });
});
