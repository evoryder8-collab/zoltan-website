// Nav pill (sections, sound, book) and anchor scrolling.
import { t } from '../i18n/index.js';
import { sound } from '../lib/audio.js';
import { drawLaurelSvg } from '../lib/laurel.js';
import { buzz } from '../lib/tilt.js';
import { replayIntro } from './intro.js';

const JUMP = 1.4; // seconds a menu jump takes

export function initNav({ lenis, onJump }) {
  const nav = document.getElementById('nav');
  const mark = nav.querySelector('.nav__mark');
  drawLaurelSvg(mark, { radius: 34, pairs: 6, stroke: 2.2 });
  mark.classList.add('laurel-svg', 'is-static');
  mark.insertAdjacentHTML('beforeend', '<text x="-1" y="11" text-anchor="middle" fill="var(--pearl)" font-family="Bodoni Moda Variable, Georgia, serif" font-size="31" font-style="italic" letter-spacing="-1">ZK</text>');

  // the logo replays the opening, intro and all
  nav.querySelector('.nav__brand').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation(); // not the anchor scroll below
    sound.tap();
    replayIntro();
  });

  // sound
  const st = nav.querySelector('.sound-toggle');
  st.hidden = !sound.supported;
  const syncSound = () => {
    st.setAttribute('aria-pressed', sound.enabled);
    st.setAttribute('aria-label', t(sound.enabled ? 'a11y.soundOff' : 'a11y.soundOn'));
  };
  st.addEventListener('click', () => {
    sound.enable(!sound.enabled);
    sound.tap();
  });
  addEventListener('soundchange', syncSound);
  addEventListener('langchange', syncSound);
  syncSound();

  // phones: full-screen menu
  const menu = document.getElementById('menu');
  const menuBtn = nav.querySelector('.menu-btn');
  const menuLaurel = menu.querySelector('.menu__laurel');
  menu.querySelectorAll('.menu__links a').forEach((a, i) => a.style.setProperty('--i', i));
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', open);
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      menu.hidden = false;
      lenis?.stop();
      menuLaurel.classList.remove('is-drawn');
      requestAnimationFrame(() => {
        menu.classList.add('is-open');
        menuLaurel.classList.add('is-drawn');
      });
      sound.whoosh(0.9);
    } else {
      menu.classList.remove('is-open');
      lenis?.start();
      setTimeout(() => !menu.classList.contains('is-open') && (menu.hidden = true), 800);
    }
    buzz(10);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && menu.classList.contains('is-open') && setMenu(false));

  // anchors: smooth via Lenis when it's running
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.start();
    // where the jump lands, so entrances can wait for it (the last section stops at the page's end)
    const y = id === 'top' ? 0 : target.getBoundingClientRect().top + scrollY - 84;
    if (lenis) onJump?.(Math.min(y, document.documentElement.scrollHeight - innerHeight), JUMP * 1000 + 100);
    if (lenis) lenis.scrollTo(id === 'top' ? 0 : target, { offset: -84, duration: JUMP });
    else target.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(history.state, '', `${location.search}#${id}`);
  });

  // highlight the section in view
  const links = new Map([...nav.querySelectorAll('.nav__links a')].map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a, id) => a.classList.toggle('is-active', id === e.target.id));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  links.forEach((a, id) => io.observe(document.getElementById(id)));

  return {
    show() {
      nav.classList.add('is-in');
    },
  };
}
