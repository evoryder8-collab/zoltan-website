// The championship globe and the result cards under it. The cards drive the globe.
import { EVENTS, CARDS, HOME } from '../config.js';
import { t } from '../i18n/index.js';
import { icon } from '../lib/icons.js';
import { esc } from '../lib/dom.js';
import { whileNear } from '../lib/lazy.js';
import { sound } from '../lib/audio.js';

let globe = null;
let active = null;

export function renderEvents() {
  document.getElementById('event-cards').innerHTML = CARDS.map((id) => EVENTS.find((e) => e.id === id)).map((e) => {
    const k = `champs.events.${e.id}`;
    const titles = t(`${k}.titles`).map((ti) => `<li class="event__title">${esc(ti)}</li>`).join('');
    const go = e.lngLat
      ? `<button type="button" class="event__go" data-event="${e.id}">${icon('globe')}<span>${esc(t('champs.viewOnGlobe'))}</span></button>`
      : `<button type="button" class="event__go" disabled>${icon('pin')}<span>${esc(t('champs.noLocation'))}</span></button>`;
    return `
      <li class="event event--${e.id} glass${active === e.id ? ' is-active' : ''}">
        <p class="event__meta"><span>${icon('clock')}<span>${esc(t(`${k}.date`))}</span></span><span>${icon('pin')}<span>${esc(t(`${k}.place`))}</span></span></p>
        <h3 class="event__name">${esc(t(`${k}.name`))}</h3>
        <ul class="event__titles">${titles}</ul>
        ${go}
      </li>`;
  }).join('');
}

export function initChampionships({ reduced, lenis, onFail }) {
  // phones turn the globe with a sideways swipe; say so
  const hint = document.querySelector('.globe__hint [data-i18n]');
  if (hint && matchMedia('(pointer: coarse)').matches) {
    hint.setAttribute('data-i18n', 'globe.hintTouch');
    hint.textContent = t('globe.hintTouch');
  }

  // cards → globe
  document.getElementById('event-cards').addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-event]');
    if (!btn) return;
    active = btn.dataset.event;
    document.querySelectorAll('.event').forEach((li) => li.classList.toggle('is-active', li.contains(btn)));
    const frame = document.querySelector('.globe');
    if (lenis) lenis.scrollTo(frame, { offset: -110, duration: 1.2 });
    else frame.scrollIntoView({ behavior: 'smooth', block: 'center' });
    sound.tap();
    (await globe)?.flyTo(active);
  });

  // globe: on phones it goes when it is far away, so everything else has the
  // memory, and comes back on the way up
  const map = document.getElementById('globe');
  whileNear(map, {
    near: '1600px',
    far: matchMedia('(pointer: coarse)').matches ? '3200px' : null,
    mount: () => {
      globe = import('./globe.js')
        .then((m) => m.mountGlobe(map, { events: EVENTS, home: HOME, reduced }))
        .catch((err) => {
          console.warn('[globe] unavailable', err);
          onFail?.(map.closest('.globe'));
          return null;
        });
    },
    unmount: () => {
      globe?.then((g) => g?.destroy());
      globe = null;
    },
  });
}
