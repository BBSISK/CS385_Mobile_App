// src/components/IntroVideo.web.tsx
import { useEffect, useRef, useState } from 'react';
import { INTRO_POSTER_SRC, INTRO_SEEN_KEY, INTRO_VIDEO_SRC, shouldShowIntro } from '../lib/intro';

/** Reads the "seen" flag; private browsing can block localStorage, so treat errors as "not seen". */
function readSeen(): boolean {
  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Nothing to do: the intro will just show again next time.
  }
}

/**
 * Full-screen 30-second intro video shown the first time someone opens the web app.
 *
 * Browsers only allow a video to start by itself when it is muted, so it starts muted with a
 * "Tap for sound" button. Skip, the end of the video or "Get started" closes it, and the
 * browser remembers so it is not shown again (see `shouldShowIntro` for `?intro=1`).
 */
export default function IntroVideo() {
  const [open, setOpen] = useState(() => shouldShowIntro(window.location.search, readSeen()));
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  // Mark it seen as soon as it is shown, so a reload part-way through doesn't replay it.
  useEffect(() => {
    if (open) markSeen();
  }, [open]);

  // Escape closes it, like any pop-up.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const soundOn = () => {
    const v = video.current;
    if (!v) return;
    v.muted = false;
    setMuted(false);
    // If it already finished, play it again from the start with sound.
    if (v.ended) {
      v.currentTime = 0;
      setEnded(false);
    }
    void v.play();
  };

  const close = () => setOpen(false);

  // The video is itself a recording of the app, so the controls sit in bars above and below
  // it rather than on top of it, where they would look like part of the app.
  return (
    <div role="dialog" aria-modal="true" aria-label="MintedMU intro video" style={styles.backdrop}>
      <div style={styles.column}>
        <div style={styles.topBar}>
          <span style={styles.title}>Welcome to MintedMU</span>
          <button
            type="button"
            onClick={close}
            aria-label={ended ? 'Close intro' : 'Skip intro'}
            style={styles.ghost}
          >
            {ended ? 'Close ✕' : 'Skip ›'}
          </button>
        </div>
        <div style={styles.videoBox}>
          <video
            ref={video}
            src={INTRO_VIDEO_SRC}
            poster={INTRO_POSTER_SRC}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setEnded(true)}
            // If the file can't load (offline, blocked), don't trap the student behind a black box.
            onError={close}
            style={styles.video}
          />
        </div>
        <div style={styles.bottomBar}>
          {ended ? (
            <>
              <button type="button" onClick={soundOn} style={styles.ghost}>
                ↻ Watch again
              </button>
              <button type="button" onClick={close} style={styles.cta}>
                Get started
              </button>
            </>
          ) : muted ? (
            <button type="button" onClick={soundOn} style={styles.cta}>
              🔊 Tap for sound
            </button>
          ) : (
            <span style={styles.hint}>30-second intro</span>
          )}
        </div>
      </div>
    </div>
  );
}

// Plain DOM styles: this file only runs in the browser.
const pill: React.CSSProperties = {
  border: 'none',
  borderRadius: 999,
  cursor: 'pointer',
  fontFamily: 'system-ui, -apple-system, sans-serif',
  fontWeight: 600,
  color: '#fff',
};

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 10000,
    background: 'rgb(22, 17, 33)',
    display: 'flex',
    justifyContent: 'center',
  },
  // Top bar, video, bottom bar. On a phone it fills the screen; on a laptop it is phone-width.
  column: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    maxWidth: 480,
    height: '100dvh',
    padding: '12px 16px 16px',
    boxSizing: 'border-box',
    gap: 12,
  },
  topBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    color: '#fff',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: 18,
    fontWeight: 700,
  },
  videoBox: { flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center' },
  // The video is vertical (9:16): as tall as the space allows, never cropped.
  video: {
    height: '100%',
    maxWidth: '100%',
    aspectRatio: '9 / 16',
    objectFit: 'contain',
    borderRadius: 16,
    background: '#000',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
  },
  bottomBar: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
  },
  ghost: { ...pill, padding: '8px 16px', fontSize: 15, background: 'rgba(255, 255, 255, 0.14)' },
  cta: { ...pill, padding: '12px 28px', fontSize: 17, background: '#6750A4' },
  hint: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: 14,
  },
};
