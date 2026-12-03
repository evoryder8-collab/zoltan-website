// The intro asks one thing: sound on? A big "Yes (recommended)" and a quieter
// "No". The tap is the gesture that lets audio start and iOS ask for motion
// access, and it goes straight into the opening (opening.js). The site opens in
// English; the nav's switch changes the language.
// Nothing changes on hover: iOS swallows a tap whose hover changes the page.
// Shown once per session.
import { sound } from '../lib/audio.js';
import { requestTilt, buzz } from '../lib/tilt.js';

const SEEN = 'zoltan.entered';

/** The header's logo plays it all again: the intro is forgotten for this visit
 *  and the page loads afresh at the top (without any #section in the address,
 *  which would send it back down). */
export function replayIntro() {
  try {
    sessionStorage.removeItem(SEEN);
  } catch {}
  location.assign(location.pathname + location.search);
}

export function runIntro({ reduced }) {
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
    el.querySelector('[data-step="sound"]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sound]');
      if (!b || done) return;
      done = true;
      const on = b.dataset.sound === 'on';
      sound.enable(on);
      // still inside the tap: lets the film start with sound later (iOS)
      dispatchEvent(new CustomEvent('soundgesture', { detail: { on } }));
      if (on) sound.chime();
      buzz(12);
      requestTilt(); // iOS: must be asked inside this tap
      try {
        sessionStorage.setItem(SEEN, '1');
      } catch {}
      // the opening (opening.js) takes it from here
      if (reduced) el.hidden = true;
      resolve({ skipped: false });
    });
  });
}
