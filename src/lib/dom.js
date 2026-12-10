export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * style.setProperty for values a loop writes every frame: skips a value that
 * is already set, so a still loop costs the browser no restyle.
 */
export function setVar(el, name, value) {
  const set = (el.__vars ??= {});
  if (set[name] === value) return;
  set[name] = value;
  el.style.setProperty(name, value);
}

const BRACKET = /\[[^\]]+\]/;

/** Wraps [placeholder] text in <span class="ph"> so it reads as unfinished. */
export function markPlaceholders(root = document.body) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      BRACKET.test(n.nodeValue) && !n.parentElement.closest('.ph, script, style, textarea, title') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    node.nodeValue.split(/(\[[^\]]+\])/).forEach((part) => {
      if (!part) return;
      if (BRACKET.test(part)) {
        const span = document.createElement('span');
        span.className = 'ph';
        span.textContent = part;
        frag.append(span);
      } else frag.append(part);
    });
    node.replaceWith(frag);
  }
}

/** How much of a block must be past the entrance line before it floats in: a
 *  third of it, or (a tall card) 18% of the screen. */
export const revealNeed = (height, screen) => Math.min(height * 0.35, screen * 0.18);

/**
 * Fades [data-reveal] elements in as they scroll into view, staggered per parent.
 * `need(height, screen)` is how much of a block must be past the line (8% above
 * the bottom of the screen) first; the link page passes () => 0, so a card that
 * peeks in at the fold of its first screen shows at once.
 */
export function initReveals({ reduced, need = revealNeed }) {
  const els = [...document.querySelectorAll('[data-reveal]')];
  if (reduced) {
    els.forEach((el) => el.classList.add('is-revealed'));
    return { observe() {} };
  }
  // Started at its first sliver, a tall card had finished arriving, unseen,
  // under the card still being read: it starts once there is enough of it to see.
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        if (e.intersectionRect.height < need(e.boundingClientRect.height, e.rootBounds?.height ?? innerHeight)) continue;
        e.target.classList.add('is-revealed');
        io.unobserve(e.target);
      }
    },
    // told at every twentieth of the block that crosses the line
    { rootMargin: '0px 0px -8% 0px', threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
  );
  const observe = (list) => {
    const byParent = new Map();
    list.forEach((el) => {
      const k = el.parentElement;
      const n = byParent.get(k) || 0;
      byParent.set(k, n + 1);
      el.style.setProperty('--d', `${Math.min(n, 6) * 0.08}s`);
      io.observe(el);
    });
  };
  observe(els);
  return { observe };
}
