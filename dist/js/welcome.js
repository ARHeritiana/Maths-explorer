// The home guides students from a class to a chapter; the gallery retains its shared drawings.
import {liveCourses,isLiveHash} from './live-curriculum.js';
import {rememberCourse} from './navigation-state.js';
import {discoveryChapters} from './catalogue-data.js';
import {icon} from './icons.js';
import {SECTIONS} from './site-map.js';
import {FigureEngine,readouts} from './figure-engine.js';
import {makeParabola} from './figure-scenes.js';
const E=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const homeChapters=index=>{
 const routes=new Set(index.map(x=>x.route));
 return discoveryChapters.filter(c=>liveCourses.some(course=>course.id===c.course)&&routes.has('#chapter/'+c.id));
};
// The figure every home shows: one parabola to move, with its numbers.
const homeFigure=(pair,link,label)=>`<aside class="quiet-figure" aria-labelledby="figure-heading"><p class="small-label">${label}</p><figure class="home-plate"><figcaption class="plate-top"><b id="figure-heading">${pair("Et si tu déplaçais le sommet ?","What if you moved the vertex?")}</b></figcaption><div class="figure-stage" id="home-figure-stage"><span class="figure-hint">${pair("Glisse un point pour transformer la parabole.","Drag a point to transform the parabola.")}</span></div><div class="figure-numbers" id="home-figure-numbers"></div></figure><p class="figure-description">${pair("Observe ce qui change, puis essaie de l’expliquer.","Observe what changes, then try to explain it.")}</p><a class="text-link quiet-link" href="${link("lab/quadratic")}"><span>${pair("Poursuivre dans le laboratoire","Continue in the laboratory")}</span> →</a><p class="figure-status sr-only" role="status" aria-live="polite"></p></aside>`;
// The home (owner request, 30 November 2026): two doors (student, teacher), then the four student sections, each in one
// plain sentence. No form, no profile to choose: a class button opens that class's chapters and is remembered.
export function homePage({pair,t,link,index=[],last=''}) {
 const resume=homeChapters(index).find(c=>c.id===last);
 const classes=liveCourses.map(c=>`<li><a class="class-pick" href="${link('resources',c.id)}" data-course-pick="${E(c.id)}"><b>${E(c.title[0])}</b><span aria-hidden="true">→</span></a></li>`).join('');
 const cards=SECTIONS.filter(s=>s.id!=='teach').map(s=>{const first=s.hub?link(s.id):link(s.tabs[0][0]);return `<li><a class="home-card" href="${first}" data-home-section="${s.id}">${icon(s.icon,28)}<span><b>${pair(...s.label)}</b><small>${pair(...s.intro)}</small></span></a></li>`;}).join('');
 const teach=SECTIONS.find(s=>s.id==='teach');
 return `<main id="main" class="page entrance home-simple home-v9" tabindex="-1"><div class="opening"><p class="greeting"><span lang="mg">Tonga soa</span><span>${pair("Bienvenue","Welcome")}</span></p><h1><span>${pair("Les maths se voient,","Maths you can see,")}</span> <span class="home-highlight">${pair("se manipulent et se racontent.","handle and tell.")}</span></h1></div>
<div class="home-doors"><section class="home-door home-door-student" aria-labelledby="door-student"><h2 id="door-student">${pair("Élève : choisis ta classe","Student: pick your class")}</h2><ul class="class-list">${classes}</ul>${resume?`<p class="home-resume" id="home-resume">${pair("Reprendre :","Continue:")} <a href="${link('chapter',resume.id)}">${E(resume.title[0])}</a></p>`:''}</section>
<section class="home-door home-door-teacher" aria-labelledby="door-teacher"><h2 id="door-teacher">${pair("Professeur","Teacher")}</h2><p>${pair(...teach.intro)}</p><a class="door-cta" href="${link('teach')}" data-set-entry="teacher">${pair("Ouvrir l’espace enseignant","Open the teacher area")} <span aria-hidden="true">→</span></a></section></div>
<section class="home-sections" aria-labelledby="home-more"><h2 id="home-more">${pair("Ou choisis ce que tu veux faire","Or pick what you want to do")}</h2><ul class="home-card-list">${cards}</ul></section>
${homeFigure(pair,link,pair("Essaie tout de suite","Try it now"))}</main>`;
}
// One fixed, directly manipulable scene. No slideshow or competing figure selectors.
export function mountHomeFigure(root,{lang='fr',reduced=false}={}) {
 const stage=root.querySelector('#home-figure-stage');if(!stage)return {destroy(){},retheme(){}};
 const update=readouts(root.querySelector('#home-figure-numbers'));
 return FigureEngine(stage,makeParabola(lang==='en'?1:0),{
  reduced,
  label:lang==='en'?'Interactive parabola. H selects a point, arrows move it, plus and minus zoom, zero recentres.':'Parabole interactive. H sélectionne un point, les flèches le déplacent, plus et moins zooment, zéro recentre.',
  say:m=>root.querySelector('.figure-status').textContent=m,onScene:update,onFrame:update,
 });
}

const card = (l, href, t, pair, link) => { const name = E(t(l.short || l.title)); return `<a class="wonder" href="${link(href,l.id)}"><canvas data-art="${l.id}" role="img" aria-label="${name}"></canvas><span class="wonder-body"><strong>${name}</strong><span>${E(t(l.intro))}</span></span></a>`; };
export function galleryPage({ pair, t, link, labs }) {
  const items = labs.filter((l) => l.custom);
  return `<main id="main" class="page gallery-page" tabindex="-1">
  <div class="page-heading"><div><h1>${pair("Curiosités", "Curiosities")}</h1><p>${pair("Des idées de mathématiques qui se regardent d’abord. Touche, glisse, change un réglage : chaque pièce se manipule.", "Mathematical ideas that you look at first. Touch, drag, change a setting: every piece can be handled.")}</p></div></div>
  <div class="wonder-grid">${items.map((l) => card(l, "gallery", t, pair, link)).join("")}</div>
  <p class="editorial-note">${pair("Pour des expériences guidées autour de formules, de courbes et de données, voir le laboratoire.", "For guided experiments with formulas, curves and data, see the laboratory.")} <a href="${link("lab")}">${pair("Ouvrir le laboratoire", "Open the laboratory")}</a></p>
</main>`;
}
