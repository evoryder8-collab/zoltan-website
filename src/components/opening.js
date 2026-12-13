// The opening: from the intro card to the homepage, like a title sequence.
//   1 · the card's contents dissolve upward and the glass collapses into a
//       single line of crimson light across the screen
//   2 · the laurel swells, turns and burns out
//   3 · the name lifts out of the card and flies into its place in the hero,
//       on a deep whoosh
//   4 · as it lands, the light opens like a lens into a soft portal that
//       widens until the hero fills the screen, with a low swell, a whoosh and
//       a shockwave through the silk, and the portrait and laurel come in
import { gsap } from 'gsap';
import { onScrollPastIntro } from './intro.js';
import { sound } from '../lib/audio.js';

export function playOpening({ silk, hero, returning }) {
  hero.pause();
  const intro = document.getElementById('intro');
  const card = intro.querySelector('.intro__card');
  const title = intro.querySelector('.intro__title');
  const laurel = intro.querySelector('.intro__laurel');
  const nameInner = document.querySelector('.hero__name-inner');

  intro.insertAdjacentHTML('beforeend', '<div class="intro__veil"></div><div class="intro__rim"></div><div class="intro__seam"></div>');
  const veil = intro.querySelector('.intro__veil');
  const rim = intro.querySelector('.intro__rim');
  const seam = intro.querySelector('.intro__seam');

  intro.classList.add('is-opening');
  intro.scrollTo(0, 0); // where overflow: clip isn't supported yet

  // the card's own entrance animation would override GSAP's transforms
  card.style.animation = 'none';
  gsap.set(card, { opacity: 1, y: 0, scale: 1 });

  // ── the name's flight: measure where it lands, start it on the card ──
  gsap.set(nameInner, { clearProps: 'transform,filter' });
  const to = nameInner.getBoundingClientRect();
  const from = title.getBoundingClientRect();
  // The flight belongs to the page, even while Safari is scrolling it.
  const pageTop = to.top + scrollY;
  const clone = document.createElement('div');
  clone.className = 'hero__name opening-name';
  clone.setAttribute('aria-hidden', 'true');
  clone.innerHTML = `<span class="hero__name-inner">${nameInner.innerHTML}</span>`;
  Object.assign(clone.style, { position: 'absolute', left: `${to.left}px`, top: `${pageTop}px` });
  document.body.append(clone);
  // line-height can offset the inner box from the wrapper: correct so the
  // clone's name sits exactly on the real one, then scale around its centre
  const got = clone.firstElementChild.getBoundingClientRect();
  const left = to.left + (to.left - got.left);
  const topPx = pageTop + (to.top - got.top);
  Object.assign(clone.style, { left: `${left}px`, top: `${topPx}px` });
  const toCx = to.left + to.width / 2;
  const toCy = to.top + to.height / 2;
  gsap.set(clone, {
    transformOrigin: `${toCx - left}px ${toCy + scrollY - topPx}px`,
    x: from.left + from.width / 2 - toCx,
    y: from.top + from.height / 2 - toCy,
    scale: from.width / to.width,
    opacity: 0,
  });

  return new Promise((resolve) => {
    const bits = card.querySelectorAll('.intro__kicker, .intro__surname, .intro__line, .intro__step:not([hidden])');
    let stop;
    const finish = () => {
      stop?.();
      gsap.set(nameInner, { opacity: 1, yPercent: 0, filter: 'none' });
      clone.remove();
      intro.hidden = true;
      intro.classList.remove('is-opening');
      resolve();
    };
    const tl = gsap.timeline({ onComplete: finish });
    tl.to(bits, { opacity: 0, y: -16, filter: 'blur(8px)', duration: 0.5, stagger: 0.05, ease: 'power2.in' }, 0)
      // the title becomes the hero's name
      .set(clone, { opacity: 1 }, 0.42)
      .set(title, { opacity: 0 }, 0.42)
      .to(clone, { x: 0, y: 0, scale: 1, duration: 1.5, ease: 'expo.inOut' }, 0.42)
      .add(() => sound.flight(1.5), 0.42)
      // the glass collapses into a line of light
      .to(card, { scaleY: 0.012, scaleX: 1.2, duration: 0.75, ease: 'power4.inOut' }, 0.38)
      .to(card, { opacity: 0, duration: 0.25 }, 0.95)
      .fromTo(seam, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.85, ease: 'power3.inOut' }, 0.5)
      // no blur: filtering a large SVG every frame stalls phone GPUs
      .to(laurel, { scale: 1.9, rotate: -16, opacity: 0, duration: 1.9, ease: 'power3.inOut' }, 0.3);
    // the portal opens as the name lands
    const open = 2;
    // the portal: the line of light opens into a narrow lens (rx, ry: the
    // ellipse's radii, % of the screen), which then widens past every corner
    const portal = { rx: 55, ry: 0.4 };
    const draw = () => {
      for (const el of [veil, rim]) {
        el.style.setProperty('--rx', `${portal.rx.toFixed(2)}%`);
        el.style.setProperty('--ry', `${portal.ry.toFixed(2)}%`);
      }
    };
    draw();
    tl.add(() => {
      sound.reveal();
      silk.ripple(innerWidth / 2, innerHeight / 2);
      silk.flare();
    }, open)
      .to(portal, { rx: 78, ry: 16, duration: 0.75, ease: 'power2.out', onUpdate: draw }, open)
      .to(portal, { rx: 210, ry: 210, duration: 1.9, ease: 'power3.inOut', onUpdate: draw }, open + 0.45)
      .fromTo(rim, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' }, open + 0.1)
      .to(rim, { opacity: 0, duration: 1.1, ease: 'power2.in' }, open + 1.1)
      // the light softens into the opening at once, never across him
      .to(seam, { scaleX: 1.15, opacity: 0, duration: 0.45, ease: 'power2.out' }, open + 0.02)
      .add(() => hero.play(), open - 0.1);

    if (!returning) return;
    const skip = () => {
      tl.kill();
      hero.play();
      // Land the visible lettering on the real heading, which moves with the page.
      const flying = title.style.opacity === '0' ? clone.firstElementChild : title;
      const rect = flying.getBoundingClientRect();
      const target = nameInner.getBoundingClientRect();
      clone.remove();
      title.style.opacity = '0';
      gsap.fromTo(nameInner, {
        opacity: 1, transformOrigin: 'left top',
        x: rect.left - target.left, y: rect.top - target.top, scale: rect.width / target.width,
      }, { x: 0, y: 0, scale: 1, duration: 0.22, ease: 'power3.out' });
      gsap.to(intro, { opacity: 0, duration: 0.22, ease: 'power2.out', onComplete: finish });
    };
    stop = onScrollPastIntro(skip);
  });
}
