// The hub page of a section (#practice, #explore, #read, #teach): every page of the section as one card with a plain
// sentence, so that nobody has to guess what a tab holds. Pure markup; the list comes from site-map.js.
import { icon } from './icons.js';
const COURSE_TABS = ['resources', 'bank', 'slides'];
// `recent`: markup of the pages of this section opened recently on the device (classroom-context.js), or ''.
export function hubPage({ section, pair, link, course = '', recent = '' }) {
  if (!section) return '';
  const href = id => (COURSE_TABS.includes(id) && course ? link(id, course) : link(id));
  const cards = section.tabs.map(([id, fr, en, ic, dfr, den]) =>
    `<li><a class="hub-card" href="${href(id)}" data-hub-tab="${id}">${icon(ic, 28)}<span class="hub-card-body"><b>${pair(fr, en)}</b><small>${pair(dfr, den)}</small></span><span class="hub-card-arrow" aria-hidden="true">→</span></a></li>`).join('');
  return `<main id="main" class="page hub-page" data-hub="${section.id}" tabindex="-1"><div class="page-heading"><div><h1>${pair(...section.label)}</h1><p class="page-intro">${pair(...section.intro)}</p></div></div><ul class="hub-grid">${cards}</ul>${recent}</main>`;
}
