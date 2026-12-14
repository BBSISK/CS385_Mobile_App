// src/lib/intro.ts
/** localStorage key that records that this browser has seen the intro video. */
export const INTRO_SEEN_KEY = 'mintedmu.introSeen.v1';

/** Where the intro video and its poster are served from (copied from `public/` by `expo export`). */
export const INTRO_VIDEO_SRC = '/intro/mintedmu-intro.mp4';
export const INTRO_POSTER_SRC = '/intro/mintedmu-intro-poster.jpg';

/**
 * Decides whether to show the 30-second intro video when the web app opens.
 *
 * New visitors see it once; after that it stays hidden. `?intro=1` in the address always
 * shows it (handy for a demo) and `?intro=0` never does (handy for tests and screencasts).
 *
 * @param search The page's query string, e.g. `window.location.search`.
 * @param seen Whether this browser has already seen the intro.
 */
export function shouldShowIntro(search: string, seen: boolean): boolean {
  const flag = new URLSearchParams(search).get('intro');
  if (flag === '1') return true;
  if (flag === '0') return false;
  return !seen;
}
