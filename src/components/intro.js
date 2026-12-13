// The intro asks one thing: sound on? A big "Yes (recommended)" and a quieter
// "No". The tap is the gesture that lets audio start and iOS ask for motion
// access, and it goes straight into the opening (opening.js).
// Nothing changes on hover: iOS swallows a tap whose hover changes the page.
// Shown once per session.
import { sound } from '../lib/audio.js';
import { requestTilt, buzz } from '../lib/tilt.js';

const SEEN = 'zoltan.entered';

// The session flag skips the card. The persistent flag also covers a reload
// before the first answer. Earlier versions only saved the sound choice.
export function hasVisited() {
  try {
    if (localStorage.getItem('zoltan.visited') === '1') return true;
    localStorage.setItem('zoltan.visited', '1');
    return localStorage.getItem('zoltan.sound') !== null;
  } catch {
    try {
      return sessionStorage.getItem(SEEN) === '1';
    } catch {
      return false;
    }
  }
}

export function onScrollPastIntro(skip) {
  const stop = () => removeEventListener('scroll', check);
  const check = () => {
    if (scrollY < 24) return;
    stop();
    skip();
  };
  addEventListener('scroll', check, { passive: true });
  check();
  return stop;
}

/** The header's logo plays it all again: the intro is forgotten for this visit
 *  and the page loads afresh at the top (without any #section in the address,
 *  which would send it back down). */
export function replayIntro() {
  try {
    sessionStorage.removeItem(SEEN);
  } catch {}
  location.assign(location.pathname + location.search);
}

export function runIntro({ reduced, returning }) {
  const el = document.getElementById('intro');
  let seen = false;
  try {
    seen = sessionStorage.getItem(SEEN) === '1';
  } catch {}
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('nointro')) seen = true;
  if (seen) {
    el.hidden = true;
    // sound needs a gesture: honour a saved "on" at the first tap
    sound.restore();
    return Promise.resolve({ skipped: true });
  }

  return new Promise((resolve) => {
    el.querySelector('.intro__laurel').classList.add(reduced ? 'is-static' : 'is-drawn');
    sound.prefetch(); // the sound effects, ready for a "Yes"
    setTimeout(() => el.querySelector('.btn-yes').focus({ preventScroll: true }), 60);

    let done = false;
    const enter = () => {
      done = true;
      try {
        sessionStorage.setItem(SEEN, '1');
      } catch {}
      if (reduced) el.hidden = true;
      resolve({ skipped: false });
    };
    const stop = returning && onScrollPastIntro(() => {
      sound.restore();
      enter();
    });
    el.querySelector('[data-step="sound"]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sound]');
      if (!b || done) return;
      if (stop) stop();
      const on = b.dataset.sound === 'on';
      sound.enable(on);
      // still inside the tap: lets the film start with sound later (iOS)
      dispatchEvent(new CustomEvent('soundgesture', { detail: { on } }));
      if (on) sound.chime();
      buzz(12);
      requestTilt(); // iOS: must be asked inside this tap
      enter();
    });
  });
}
