// Recognition: the judge's verdict plays while it's on screen. It speaks by
// itself, from the top, once through, and then loops on quietly (its words
// are subtitled in the video), for every visitor, whatever they answered at
// the intro; the button mutes it, and so does switching the page's sound
// off later. The soundtrack steps back while it speaks. Browsers only let a video speak unprompted after a tap has
// played it, so the visitor's taps on the page unlock it on the way down.
import { t } from '../i18n/index.js';
import { whileNear } from '../lib/lazy.js';
import { sound } from '../lib/audio.js';
import { buzz } from '../lib/tilt.js';

const BASE = import.meta.env.BASE_URL;
const FILM = 'verdict-540.mp4'; // encoded at the size it's shown, a keyframe every second

// a film's file is fetched when it's close (`ready` says it's there); on
// phones let go again when it's far away
function lazySrc(video, file, ready) {
  whileNear(video, {
    near: '800px',
    far: matchMedia('(pointer: coarse)').matches ? '2400px' : null,
    mount: () => {
      video.src = `${BASE}media/${file}`;
      video.preload = 'auto';
      ready?.();
    },
    unmount: () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
    },
  });
}

// A film starts once nearly half of it is on screen and carries on until it
// has left entirely: a paused frame is never left standing in view. Returns
// a getter for whether it's on.
function whileSeen(video, enter, leave) {
  let seen = false;
  new IntersectionObserver(
    ([e]) => {
      const now = e.isIntersecting && (seen || e.intersectionRatio >= 0.45);
      if (now === seen) return;
      seen = now;
      (seen ? enter : leave)();
    },
    { threshold: [0, 0.45] },
  ).observe(video);
  return () => seen;
}

export function initHonours({ reduced }) {
  const film = document.querySelector('#recognition .verdict__film');
  const video = film.querySelector('.verdict__video');
  const btn = film.querySelector('.verdict__sound');
  const label = btn.querySelector('.verdict__sound-label');

  const sync = () => {
    label.textContent = t(video.muted ? 'honours.soundOff' : 'honours.soundOn');
    btn.setAttribute('aria-pressed', !video.muted);
    btn.classList.toggle('is-muted', video.muted);
    sound.duck(!video.muted && !video.paused, 'verdict');
  };
  addEventListener('langchange', sync);

  if (reduced) {
    video.controls = true;
    lazySrc(video, FILM);
    sync();
    return;
  }

  let inView = false;
  let chosen = null; // the visitor's own call: this button, or the page's sound switched off
  let unlocked = false; // it has spoken once, so the browser lets it again
  let starting = null;
  const wants = () => chosen ?? true;

  // If the voice advances a second without a new picture, seek in place once per spoken pass.
  let frameDue = null;
  const checkFrame = () => {
    if (!inView || document.hidden || video.paused || video.seeking || video.muted) return;
    const now = video.currentTime;
    if (frameDue === null) {
      frameDue = now + 1;
      video.requestVideoFrameCallback(() => { frameDue = null; });
    } else if (now >= frameDue) {
      video.removeEventListener('timeupdate', checkFrame);
      video.currentTime = now;
    }
  };

  const quiet = () => {
    video.removeEventListener('timeupdate', checkFrame);
    starting = null;
    video.muted = true;
    video.loop = true;
    if (inView) video.play().catch(() => {});
    sync();
  };
  const playVoice = () => {
    if (!starting || !video.muted || document.hidden || video.seeking) return;
    if (starting.at && video.readyState < video.HAVE_FUTURE_DATA) return;
    const request = starting;
    video.muted = false;
    video.loop = false;
    video.play().then(
      () => {
        if (starting !== request) return;
        starting = null;
        unlocked = true;
        frameDue = null;
        if (video.requestVideoFrameCallback) video.addEventListener('timeupdate', checkFrame);
        sync();
      },
      () => {
        if (starting !== request) return;
        if (request.at) video.currentTime = request.at; // refused: carry on where the quiet loop was
        quiet();
      },
    );
    sync();
  };
  // Use the tap to unlock playback even if the lazy source hasn't arrived yet.
  const prime = () => {
    video.muted = true;
    video.play()?.catch(() => {});
    video.pause();
  };
  // Keep Safari paused and muted during a rewind. A fresh load is already at the top.
  const speak = () => {
    if (starting) return;
    if (!video.getAttribute('src')) return prime();
    if (!video.muted) {
      if (inView) video.play().catch(() => {});
      return;
    }
    if (!video.paused) video.pause();
    starting = { at: video.currentTime };
    if (starting.at) video.currentTime = 0;
    else playVoice();
  };
  video.addEventListener('seeked', playVoice);
  video.addEventListener('canplay', playVoice);
  video.addEventListener('ended', () => {
    video.currentTime = 0;
    quiet();
  });

  // on screen with its file there: out loud if it may, quietly if not
  const arrive = () => {
    if (!inView || !video.getAttribute('src')) return;
    if (wants()) speak();
    else quiet();
  };
  whileSeen(
    video,
    () => {
      inView = true;
      arrive();
    },
    () => {
      inView = false;
      if (starting) quiet();
      video.pause();
    },
  );
  lazySrc(video, FILM, arrive);
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  // paused by the phone, not by us, while it's on screen (a call, another
  // app, the screen locking): it carries on as it was, quietly if it must
  const revive = () => {
    if (starting) return playVoice();
    if (inView && video.paused && !video.ended && !document.hidden && video.getAttribute('src')) {
      video.play().catch(() => { if (!starting) quiet(); });
    }
  };
  video.addEventListener('pause', () => setTimeout(revive, 400));
  document.addEventListener('visibilitychange', revive);

  // the page's sound switched: the verdict follows it, the switch's tap
  // letting it speak at once if it's on screen
  addEventListener('soundchange', (e) => {
    // the intro's "No" doesn't silence it; the switch, used later, does
    const atIntro = !document.getElementById('intro').hidden;
    if (!atIntro) chosen = e.detail.on ? null : false;
    if (!inView) return;
    if (e.detail.on) speak();
    else quiet();
  });

  // any tap or key on the way down unlocks it: a muted play and pause inside
  // the gesture, which nobody sees or hears (iOS lifts the restriction there).
  // On screen and kept quiet for want of one, a tap brings the voice in; a
  // swipe isn't a tap, and would only restart it silently. Once it has
  // spoken, none of this is needed.
  let x0 = 0;
  let y0 = 0;
  const unlock = (e) => {
    if (unlocked) return off();
    if (e.type === 'touchstart') {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      return;
    }
    if (film.contains(e.target)) return; // the button has its own say
    if (inView) {
      const p = e.changedTouches?.[0];
      const tap = !p || Math.hypot(p.clientX - x0, p.clientY - y0) < 12;
      if (tap && wants() && video.muted) speak();
      return;
    }
    prime();
  };
  const gestures = ['touchstart', 'touchend', 'click', 'keydown'];
  const off = () => gestures.forEach((g) => removeEventListener(g, unlock, true));
  gestures.forEach((g) => addEventListener(g, unlock, { capture: true, passive: true }));

  const toggle = () => {
    chosen = video.muted && !starting;
    if (chosen) speak();
    else quiet();
    buzz(8);
  };
  btn.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  sync();
}
