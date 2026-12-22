// « Une séance à la fois » on the lesson of a chapter page (chapter-sequence.js `coursBody`): a long lesson shows one
// séance, with previous and next. The default on a phone; the reader's choice is remembered on the device.
export const PAGING_KEY = 'mx-reading';   // localStorage: { paged?: boolean }

export function pagedChoice(env = globalThis) {
  try { const saved = JSON.parse(env.localStorage.getItem(PAGING_KEY))?.paged; if (typeof saved === 'boolean') return saved; } catch { /* storage blocked */ }
  return !!env.matchMedia?.('(max-width: 700px)').matches;
}

// Puts the choice above the séances of `root` and a pager around them. Returns { reveal(element), destroy() }.
export function mountSeancePaging(root, { L = 0, env = globalThis } = {}) {
  const parts = [...root.querySelectorAll('section.sequence-seance')];
  if (parts.length < 2) return { reveal() {}, destroy() {} };
  const doc = root.ownerDocument, say = (fr, en) => (L ? en : fr);
  let paged = pagedChoice(env), current = 0;
  const el = (tag, className, text = '') => Object.assign(doc.createElement(tag), { className, textContent: text });
  const toggle = el('button', 'secondary seance-toggle', say('Une séance à la fois', 'One séance at a time'));
  toggle.type = 'button';
  const pager = () => {
    const nav = el('nav', 'seance-pager'), back = el('button', 'secondary', `← ${say('Précédente', 'Previous')}`), where = el('span', 'seance-where'), next = el('button', 'secondary', `${say('Suivante', 'Next')} →`);
    back.type = next.type = 'button';
    nav.setAttribute('aria-label', say('Séances du chapitre', 'Séances of the chapter'));
    nav.append(back, where, next);
    back.addEventListener('click', () => show(current - 1, true));
    next.addEventListener('click', () => show(current + 1, true));
    return { nav, back, next, where };
  };
  const top = pager(), bottom = pager();
  function show(index, scroll = false) {
    current = Math.max(0, Math.min(parts.length - 1, index));
    parts.forEach((part, i) => { part.hidden = paged && i !== current; });
    for (const p of [top, bottom]) {
      p.nav.hidden = !paged;
      p.back.disabled = current === 0; p.next.disabled = current === parts.length - 1;
      p.where.textContent = `${say('Séance', 'Séance')} ${parts[current].id.split('-')[1] || current + 1}`;   // the number of the heading (some séances have no lesson text)
    }
    toggle.setAttribute('aria-pressed', String(paged));
    if (scroll) top.nav.scrollIntoView?.({ block: 'start' });
  }
  toggle.addEventListener('click', () => {
    paged = !paged;
    try { env.localStorage.setItem(PAGING_KEY, JSON.stringify({ paged })); } catch { /* storage blocked */ }
    show(current);
  });
  parts[0].before(toggle, top.nav);
  parts.at(-1).after(bottom.nav);
  show(0);
  return {
    // shows the séance that holds `target`: an outline link can point anywhere in the chapter
    reveal(target) { const i = parts.findIndex((part) => part.contains(target)); if (i >= 0 && parts[i].hidden) show(i); },
    destroy() {},
  };
}
