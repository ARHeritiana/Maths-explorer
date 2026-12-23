import {currentCourse,rememberCourse} from './navigation-state.js';
import {organizePage} from './page-ergonomics.js';
import {isLiveRoute, isLiveHash, liveDiscovery, liveChapterCourse} from './live-curriculum.js';
import {discoveryChapters} from './catalogue-data.js';
import { installHoverDetails } from "./nav-flyout.js";
import {installControlPolicy} from "./control-policy.js";
import {preferredLanguage,routeLanguage} from "./content-language.js";
import { rememberScrolls, restoreScrolls } from "./scroll-memory.js";
import { withEntryNav } from "./entry-nav.js";
import { isErrorRoute } from "./errors-model.js";
import { observeSvgNavigation } from "./canvas-navigation.js";
import { homePage, mountHomeFigure, galleryPage as galleryIndex } from "./welcome.js";
// The name of this edition (Maths Explorer or Matematika), written into index.html by the build (build/mxbuild/site.py).
const SITE_NAME = document.querySelector('meta[name="application-name"]')?.content || "Maths Explorer";
import { icon } from "./icons.js";
import { currentTheme, toggleTheme, installPresenting } from "./ui.js";
import { assetHref } from "./data-loader.js";
import { illuminateFeedback } from "./motion.js";
import { isAnswer, formatNumber } from "./math.js";
import * as teacherState from './teacher-state.js';
import {noteOpen,recentFor,contextStripHtml,mountContextStrip,recentItems,recentListHtml} from './classroom-context.js';
import {landingHash,homeHash,effectiveEntry,installEntrySwitch} from './teacher-entry.js';
import { SECTIONS, tabOf, sectionOfPage, isHubPage } from "./site-map.js";
import { hubPage } from "./hubs.js";
import {installOffline} from './offline.js';

const $ = (s, root = document) => root.querySelector(s);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let storageWorks = true;
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem("maths-explorer-v1") || "{}") || {};
} catch { storageWorks = false; }
if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
let preferredLang = preferredLanguage(saved.lang);
let lang = preferredLang;
installControlPolicy(document.getElementById("app"));
const completed = new Set(Array.isArray(saved.completed) ? saved.completed.filter((id) => typeof id === "string") : []);
const chapters = discoveryChapters.filter((c) => c.number > 0 && liveChapterCourse(c.id));   // number 0: cross-chapter resources, no page
const chapterIds = new Set(chapters.map((c) => c.id));
const seen = new Set(Array.isArray(saved.seen) ? saved.seen.filter((id) => chapterIds.has(id)) : []);
let last = chapterIds.has(saved.last) ? saved.last : "";
const states = {};
let challengeFilter = "all";
let currentLab = "quadratic";
let stopChapter = () => {};
let stopObject = () => {};
let stopArt = [];
let homeFigure = null;
let stopLab = () => {};
let stopViews = [];
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion = () => motionPreference.matches;
motionPreference.addEventListener?.("change", () => {
  if (reducedMotion()) document.getAnimations?.().forEach(animation => animation.cancel());
});
const t = (pair) => pair[lang === "fr" ? 0 : 1];
const fmt = (n, d = 3) => formatNumber(n, lang, d);
const pair = (fr, en) => t([fr, en]);
// The header and footer speak the reader's chosen language, even on a page whose content has one edition.
const inChosenLanguage = (draw) => { const kept = lang; lang = preferredLang; try { return draw(); } finally { lang = kept; } };
function save() {
  try {
    localStorage.setItem(
      "maths-explorer-v1",
      JSON.stringify({ lang:preferredLang, completed: [...completed], seen: [...seen], last }),
    );
  } catch {
    storageWorks = false;
  }
  if ($("footer")) $("footer").outerHTML = inChosenLanguage(footer);
}
// What a gallery exhibit remembers while the visitor browses: the values of its controls and the answer to its question.
function state(lab) {
  return (states[lab.id] ??= { values: (lab.params || []).map((p) => p[4]), answer: "", result: null });
}
function route() {
  const parts = location.hash.slice(1).split("/");
  return { page: parts[0] || "home", id: parts[1], tab: parts[2], sub: parts[3] };
}
function link(page, id = "") {
  return "#" + page + (id ? "/" + id : "");
}
const brandMark = `<svg class="brandmark" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="4" y="4" width="92" height="92" rx="18" class="bm-shape"/><path d="M4 36H96M4 68H96" class="bm-rule"/><path d="M28 4V96" class="bm-margin"/><text x="62" y="72" text-anchor="middle" font-size="58" font-family="STIX Two Text, Georgia, serif" font-weight="700" class="bm-dot">π</text></svg>`;
// Navigation: see site-map.js (five sections, hubs, one home per tab).
function header(page) {
  const contentLang = document.documentElement.lang || lang;
  const singleEdition = contentLang === "fr" ? pair("Cette page existe en français seulement.", "This page is only available in French.") : pair("Cette page existe en anglais seulement.", "This page is only available in English.");
  const tab = tabOf(page, route().id);
  const section = sectionOfPage(page, route().id);
  const dark = currentTheme() === "nuit";
  const themeLabel = dark ? pair("Passer au thème clair", "Switch to light theme") : pair("Passer au thème sombre", "Switch to dark theme");
  const COURSE_TABS = ['resources', 'bank', 'slides'];
  const destination = id => COURSE_TABS.includes(id) && currentCourse() ? link(id, currentCourse()) : link(id);
  const sectionHref = s => s.hub ? link(s.id) : destination(s.tabs[0][0]);
  const sectionLinks = SECTIONS.map(s => `<a href="${sectionHref(s)}" data-section="${s.id}" ${!s.hub && COURSE_TABS.includes(s.tabs[0][0]) ? `data-course-page="${s.tabs[0][0]}"` : ""} ${section?.id === s.id ? 'aria-current="true"' : ""}>${icon(s.icon, 20)}<span>${pair(...s.label)}</span></a>`).join("");
  // tabs of the section under the bar; a hub page lists them itself, so it shows no row
  const subnav = section && !isHubPage(page) ? `<nav class="subnav" aria-label="${pair(...section.label)}"><div class="subnav-inner">${section.hub ? `<a class="subnav-up" href="${link(section.id)}" aria-label="${pair("Toute la section", "Whole section")} ${pair(...section.label)}">${pair(...section.label)}<span aria-hidden="true"> ›</span></a>` : ""}${section.tabs.map(([id, fr, en, ic]) =>
    `<a href="${destination(id)}" ${COURSE_TABS.includes(id) ? `data-course-page="${id}"` : ""} ${tab === id ? 'aria-current="page"' : ""}>${icon(ic, 18)}<span>${pair(fr, en)}</span></a>`).join("")}</div></nav>` : "";
  const entry = teacherState.getEntry();
  return `<header class="topbar"${lang !== contentLang ? ` lang="${lang}"` : ""}><a class="brand" href="${homeHash(entry)}" aria-label="${SITE_NAME}">${brandMark}<span class="brand-name">${SITE_NAME}</span></a><button class="nav-toggle" aria-expanded="false" aria-controls="primary-nav">${pair("Menu","Menu")}</button><nav id="primary-nav" class="mainnav" aria-label="${pair("Navigation principale", "Main navigation")}">${sectionLinks}</nav><div class="tools"><a class="icon-btn" href="#search" data-search-link aria-keyshortcuts="/ Control+K" aria-label="${pair("Rechercher une ressource", "Search resources")}" title="${pair("Rechercher une ressource (touche /)", "Search resources (key /)")}"${route().page === "search" ? ' aria-current="page"' : ""}>${icon("magnifying-glass", 22)}</a><button class="icon-btn" data-theme-toggle aria-label="${themeLabel}" title="${themeLabel}">${icon(dark ? "sun" : "moon", 22)}</button><div class="language" role="group" aria-label="${pair("Langue", "Language")}"${lang !== contentLang ? ` aria-describedby="language-note" title="${singleEdition}"` : ""}><button data-lang="fr" aria-pressed="${lang === "fr"}" lang="fr">FR</button><button data-lang="en" aria-pressed="${lang === "en"}" lang="en">EN</button>${lang !== contentLang ? `<span id="language-note" class="sr-only">${singleEdition}</span>` : ""}</div></div></header>${subnav}`;
}
function footer() {
  return `<footer><span class="foot-brand">${SITE_NAME}</span><span>${storageWorks ? pair("Progression enregistrée sur cet appareil.", "Progress saved on this device.") : pair("Stockage indisponible : progression conservée pour cette session.", "Storage unavailable: progress kept for this session.")}</span><nav class="foot-links foot-map" aria-label="${pair("Plan du site", "Site map")}">${SECTIONS.map(s => `<a href="${s.hub ? link(s.id) : link(s.tabs[0][0])}">${pair(...s.label)}</a>`).join("")}</nav><nav class="foot-links" aria-label="${pair("Autres pages", "More pages")}">${effectiveEntry(teacherState.getEntry()) !== "teacher" ? `<a class="foot-switch" href="#teacher" data-set-entry="teacher">${pair("Espace professeur", "Teacher area")}</a>` : ""}<a href="#pack">${pair("Dossier sur mesure", "Custom pack")}</a><a href="#sources">${pair("Sources LaTeX", "LaTeX sources")}</a><a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.${lang}" rel="license noopener" target="_blank">${pair("Licence CC BY-NC-SA 4.0", "CC BY-NC-SA 4.0 licence")}</a></nav></footer>`;
}
// French title of a chapter, for the generators (their content is French)
const chapterTitleFr = (id) => chapters.find((c) => c.id === id)?.title?.[0] || id;
let lastPage = null;
/* Each page downloads only its own code (phones with costly data): the shell above is what the home page needs, and the
   rest is imported the first time a page needs it. The names are filled in by the loaders below. */
let labs = [], challenges = [];
let libraryPage, bindLibrary, chapterPage, bindChapter, relatedChapters;
let discoveryIndex, discoveryPage, bindDiscovery, discoveryContext, isTopicRoute;
let resolveRef, labRef, mountExperiment, labIndexPage, experimentPage, bindLabIndex;
let mountObject, articleOf, articleHtml, galleryContext, fullscreenButton, mountArt;
let VARIANTS, hasVariants, variantDefaults, randomParams, normaliseVariant, mountActivity, hasActivity, challengeIcon, originalOf, mountSolution, hasSolution, cartoonPress;
let isReading, readingPage, readAlso, historyPage, bindHistory, isHistoryRoute, mathematiciansTimelineUrl;
let basicsPage, bindBasics, isBasicsRoute, errorsPage, bindErrors, intuitionPage, fractalsPage, packPage, bindPack, sourcesPage, bindSources;
let automatismesPage, bindAutomatismes, sheetsPage, bindSheets, bankPage, bindBank, isBankRoute, slidesPage, bindSlides, mountLibrary, workshopMarkup, bindWorkshop;
const LOADERS = {
  content: async () => ({ labs, challenges } = await import("./content.js")),
  library: async () => ({ libraryPage, bindLibrary, chapterPage, bindChapter, relatedChapters } = await import("./resource-library.js")),
  discovery: async () => ({ discoveryIndex, discoveryPage, bindDiscovery, discoveryContext, isTopicRoute } = await import("./discovery.js")),
  lab: async () => {
    const [registry, mount, page] = await Promise.all([import("./lab/registry.js"), import("./lab/mount.js"), import("./lab/page.js")]);
    ({ resolveRef, labRef } = registry); ({ mountExperiment } = mount); ({ indexPage: labIndexPage, experimentPage, bindLabIndex } = page);
  },
  art: async () => ({ mountArt } = await import("./home-art.js")),
  gallery: async () => {
    const [objects, article, context, visual] = await Promise.all([import("./lab-objects.js"), import("./gallery/article.js"), import("./gallery/gallery-context.js"), import("./visual-lessons.js")]);
    ({ mountObject } = objects); ({ articleOf, articleHtml } = article); ({ galleryContext } = context); ({ fullscreenButton } = visual);
  },
  challenges: async () => {
    const [registry, cartoon] = await Promise.all([import("./challenges/registry.js"), import("./challenges/common/cartoon.js")]);
    ({ VARIANTS, hasVariants, defaults: variantDefaults, randomParams, normalise: normaliseVariant, mountActivity, hasActivity, challengeIcon, originalOf, mountSolution, hasSolution } = registry);
    ({ cartoonPress } = cartoon);
  },
  reading: async () => ({ isReading, readingPage, readAlso } = await import("./reading.js")),
  history: async () => ({ historyPage, bindHistory, isHistoryRoute, mathematiciansTimelineUrl } = await import("./history.js")),
  basics: async () => ({ basicsPage, bindBasics, isBasicsRoute } = await import("./basics-page.js")),
  errors: async () => ({ errorsPage, bindErrors } = await import("./errors.js")),
  intuition: async () => ({ intuitionPage } = await import("./intuition-page.js")),
  fractals: async () => ({ fractalsPage } = await import("./fractals-page.js")),
  pack: async () => ({ packPage, bindPack, sourcesPage, bindSources } = await import("./pack-builder.js")),
  automatismes: async () => ({ automatismesPage, bindAutomatismes } = await import("./automatismes.js")),
  sheets: async () => ({ sheetsPage, bindSheets } = await import("./worksheets.js")),
  bank: async () => ({ bankPage, bindBank, isBankRoute } = await import("./bank-page.js")),
  slides: async () => ({ slidesPage, bindSlides } = await import("./slides-page.js")),
  reader: async () => ({ mountLibrary } = await import("./library.js")),
  workshop: async () => ({ workshopMarkup, bindWorkshop } = await import("./quadratic-workshop.js")),
};
// The groups a page needs before it can be drawn; a page not listed needs only the shell.
function needs({ page, id }) {
  switch (page) {
    case "resources": case "chapter": return ["library"];
    case "lab": return ["content", "lab"];
    case "gallery": return id ? ["content", "gallery", "library", "reading"] : ["content", "art"];
    case "challenges": return ["content", "challenges", "reading"];
    case "biographies": case "stories": return ["reading"];
    case "topics": return ["content", "discovery"];
    case "history": return ["content", "discovery", "history"];
    case "basics": return ["basics"];
    case "errors": return ["errors"];
    case "intuition": return ["intuition"];
    case "fractals": return ["fractals"];
    case "pack": case "sources": return ["pack"];
    case "automatismes": return ["automatismes"];
    case "sheets": return ["sheets"];
    case "bank": return ["bank"];
    case "slides": return ["slides"];
    case "library": return ["reader"];
    case "workshop": return ["workshop"];
    default: return [];
  }
}
const loaded = new Set(), loading = new Map();
function load(name) {
  if (!loading.has(name)) loading.set(name, LOADERS[name]().then(() => { loaded.add(name); }, (error) => { loading.delete(name); throw error; }));
  return loading.get(name);
}
let drawing = 0;
// Draws the current address: at once when its code is already there, else after downloading it (returns a promise then).
function render() {
  const turn = ++drawing, app = $("#app");
  const missing = needs(route()).filter((name) => !loaded.has(name));
  if (!missing.length) { app.removeAttribute("aria-busy"); return draw(); }
  app.setAttribute("aria-busy", "true");
  if (!app.childElementCount) app.innerHTML = `<div id="main" class="page" tabindex="-1"><p role="status">${pair("Chargement…", "Loading…")}</p></div>`;
  return Promise.all(missing.map(load)).then(() => { if (turn === drawing) { app.removeAttribute("aria-busy"); return draw(); } }, () => {
    if (turn !== drawing) return;
    app.removeAttribute("aria-busy");
    app.innerHTML = `${inChosenLanguage(() => header(route().page))}<main id="main" class="page" tabindex="-1"><h1>${pair("Page indisponible", "Page unavailable")}</h1><p role="alert">${pair("La page n’a pas pu se charger. Vérifie la connexion, puis recharge.", "The page could not load. Check the connection, then reload.")}</p><p><button type="button" class="secondary" data-reload>${pair("Recharger", "Reload")}</button></p></main>`;
    $("[data-reload]").addEventListener("click", () => location.reload());
    bindCommon();
  });
}
function draw() {
  const keptScrolls = rememberScrolls($("#app")), cameFrom = lastPage;
  stopViews.forEach(stop=>stop()); stopViews=[];
  stopLab();
  stopLab = () => {};
  stopChapter();
  stopChapter = () => {};
  stopObject();
  stopArt.forEach((f) => f());
  stopArt = [];
  homeFigure?.destroy(); homeFigure = null;
  stopObject = () => {};
  let r = route();
  if (!isLiveRoute(r)) {
    history.replaceState(null, '', '#resources');
    r = route();
  }
  lang=routeLanguage(r,chapters,preferredLang);
  // The mathematicians' chronology owns its viewport and its own navigation.
  if (r.page === 'history' && (!r.id || r.id === 'people') && !r.tab) {
    window.location.replace(mathematiciansTimelineUrl(lang));
    return;
  }
  // the curiosities live in the gallery, whatever link points at them
  if (r.page === "lab" && labs.some((l) => l.id === r.id && l.custom)) { history.replaceState(null, "", link("gallery", r.id)); r = route(); }
  // A redirect may lead to a page whose code is not here yet: download it first.
  if (needs(r).some((name) => !loaded.has(name))) return render();
  document.documentElement.lang = lang;
  document.title = pair(
    `${SITE_NAME} · Laboratoire de mathématiques`,
    `${SITE_NAME} · Mathematics laboratory`,
  );
  const experiment = r.page === "lab" && r.id ? (resolveRef(labRef(r.id, r.tab)) || resolveRef(r.id))?.experiment || null : null;
  const discovery = r.page === 'topics' || r.page === 'history' ? liveDiscovery(discoveryIndex({labs,challenges,chapters})) : null;
  const valid = (r.page === "lab" && (!r.id || !!experiment)) || (r.page === "gallery" && (!r.id || labs.some(l => l.id === r.id && l.custom))) ||
    (r.page === 'history' && isHistoryRoute(r.id,r.tab)) ||
    (r.page === 'topics' && isTopicRoute(r.id,r.tab)) ||
    (r.page === "errors" && isErrorRoute(r.id)) || (r.page === "intuition" && !r.id) || (r.page === "fractals" && !r.id) ||
    (r.page === "challenges" && (!r.id || challenges.some(c => c.id === r.id))) ||
    (r.page === "home" && !r.id) || (isHubPage(r.page) && !r.id) || (r.page === "teacher" && !r.id) || (r.page === "prepare" && !r.id) || (r.page === "quick" && !r.id) || (r.page === "relax" && !r.id) || (r.page === "review" && !r.id) || r.page === "search" || (r.page === "basics" && isBasicsRoute(r.id)) || ((r.page === "biographies" || r.page === "stories") && isReading(r.page, r.id)) || r.page === "library" || r.page === "pack" || r.page === "sources" || r.page === "slides" || r.page === "automatismes" || r.page === "sheets" || (r.page === "bank" && isBankRoute(r.id, r.tab, r.sub)) ||
    (r.page === "resources" && isLiveRoute(r)) || (r.page === "workshop" && r.id === "quadratic") ||
    (r.page === "chapter" && chapters.some(c => c.id === r.id));
  const page = valid ? r.page : "missing";
  if(['resources','slides','bank'].includes(page))rememberCourse(r.id);
  if(page==='chapter')rememberCourse(chapters.find(c=>c.id===r.id)?.course);
  document.body.dataset.page=page;
  $("#app").innerHTML =
    inChosenLanguage(() => header(page)) +
    (page === "search" ? searchLoading() : page === "teacher" ? teacherLoading() : page === "prepare" ? modeLoading(pair("Préparer", "Prepare")) : page === "quick" ? modeLoading(pair("Séance rapide", "Quick lesson")) : page === "relax" ? modeLoading(pair("Détente", "Relax")) : page === "review" ? modeLoading(pair("Réviser", "Review")) : page === "basics" ? basicsPage(r.id, { t, pair, lang, assetHref }) : isHubPage(page) ? hubPage({ section: sectionOfPage(page), pair, link, course: currentCourse(), recent: recentListHtml(recentItems({ pages: [...new Set(sectionOfPage(page).tabs.map(([id]) => id.split('/')[0]).flatMap(id => id === 'resources' ? [id, 'chapter'] : [id]))], limit: 4, deep: true }), t, { title: ['Repris récemment dans cette section', 'Recently opened in this section'] }) }) : page === "home" ? homePage({ pair, t, link, index: chapters.map((c) => ({ route: "#chapter/" + c.id })), last }) : page === "workshop" ? workshopMarkup(t) : page === "pack" ? packPage(t, r.id) : page === "bank" ? bankPage(t, r.id, r.tab) : page === "sources" ? sourcesPage(t) : page === "slides" ? slidesPage(t) : page === "automatismes" ? automatismesPage(t, pair) : page === "sheets" ? sheetsPage(t) : page === "resources" ? libraryPage(t, { challenges, completed, seen, last, labs })
      : page === "topics" ? discoveryPage(discovery,r.id,r.tab,t)
      : page === "history" ? historyPage(r.id,r.tab,t,discovery)
      : page === "chapter" ? chapterPage(r.id, r.tab, t, labs)
      : page === "errors" ? errorsPage(r.id, t)
      : page === "intuition" ? intuitionPage(t)
      : page === "fractals" ? fractalsPage(t, lang)
      : page === "lab"
      ? (experiment ? experimentPage(experiment, { t, pair, link, completed, mission: r.tab || "" }) : labIndexPage({ t, pair, link, completed }))
      : page === "gallery"
      ? (r.id ? galleryDetail(r.id) : galleryIndex({ pair, t, link, labs }))
      : page === "biographies" || page === "stories"
      ? readingPage(page, r.id, t)
      : page === "challenges"
        ? challengePage(r.id)
        : page === "library"
          ? `<main id="main" tabindex="-1" class="library-page"></main>`
          : `<main id="main" tabindex="-1" class="page"><h1>${pair("Page introuvable", "Page not found")}</h1><a href="#lab">${pair("Ouvrir le laboratoire", "Open the laboratory")}</a></main>`) +
    inChosenLanguage(footer);
  // "Ressources liées" by topic under a detail page, added once its index has arrived.
  if (r.id && page !== 'topics' && valid) stopViews.push(mountContext($('#main'), `#${page}/${r.id}${page === 'history' && r.tab ? '/' + r.tab : ''}`));
  if (experiment) {
    // The mission is part of the address (#lab/<experiment>/<mission>); replaceState keeps the history clean.
    stopLab = mountExperiment($("#lab2-host"), labRef(experiment.id, r.tab), {
      mode: "full", lang,
      onMission: (id, mission) => { const hash = link("lab", id) + "/" + mission; if (location.hash !== hash) history.replaceState(null, "", hash); },
      onComplete: (id) => { completed.add(id); save(); },
    }).destroy;
  }
  if (page === "home") homeFigure = mountHomeFigure($("#main"), { lang, reduced: reducedMotion() });
  if (page === "home" || (page === "gallery" && !r.id)) stopArt = [...document.querySelectorAll("canvas[data-art]")].map((cv) => mountArt(cv, cv.dataset.art, { reduced: reducedMotion }));
  if (page === "gallery" && $("#object-stage")) stopObject = mountObject($("#object-stage").dataset.object, $("#object-stage"), { lang, reduced: reducedMotion, initialValues: state(labs.find(x=>x.id===currentLab)).values, onChange: values => { state(labs.find(x=>x.id===currentLab)).values = values; } });
  $(".skip").textContent = pair("Aller au contenu", "Skip to content");
  document.querySelectorAll('#app a[href^="#"]').forEach(a => {
    if (!isLiveHash(a.getAttribute('href'))) a.remove();
  });
  bindCommon();
  // The device remembers what was opened (Espace professeur recents) and names the class chapter on lessons and exercises.
  if (valid) {
    const recent = recentFor(page, r.id, r.tab, t, experiment ? t(experiment.title) : r.id ? ($("#main h1")?.textContent || "").replace(/\s+/g, " ").trim() : "");
    if (recent) noteOpen(recent);
    if (page === "resources" || (page === "bank" && r.id !== "annales" && !r.tab)) mountContextStrip($("#main"), contextStripHtml({ page, t, course: r.id || currentCourse() }));
  }
  if (page === "gallery" && r.id) bindGallery();
  if ((page === "gallery" && r.id) || experiment) stopViews.push(mountPracticeSlot($("#main"), experiment ? { lab: experiment.id } : { gallery: r.id }));
  if (page === "chapter" || (page === "gallery" && r.id) || experiment) stopViews.push(mountRelated($("#main"), page === "chapter" ? "#chapter/" + r.id : page === "gallery" ? "#gallery/" + r.id : "#lab/" + experiment.id));
  if (page === "lab" && !experiment) bindLabIndex($("#main"), pair);
  if (page === "challenges") stopChapter = bindChallenges();
  if (page === "errors") stopChapter = bindErrors($("#main"), t, r.id);
  if (page === "teacher") stopChapter = mountTeacher($("#main"));
  if (page === "prepare") stopChapter = mountMode($("#main"), "prepare");
  if (page === "quick") stopChapter = mountMode($("#main"), "quick");
  if (page === "relax") stopChapter = mountMode($("#main"), "relax");
  if (page === "review") stopChapter = mountMode($("#main"), "review");
  if (page === "search") stopChapter = mountSearch($("#main"), r.id);
  if (page === "basics" && r.id) stopChapter = bindBasics({ $, currentTheme });
  if (page === "resources") stopChapter = bindLibrary(t, { fmt });
  if (page === "pack") bindPack(t);
  if (page === "sources") bindSources(t);
  if (page === "slides") bindSlides(t);
  if (page === "automatismes") stopChapter = bindAutomatismes($("#main"), t, { chapterTitle: chapterTitleFr, launch: r.id === "go", list: r.id === "list" });
  if (page === "bank") stopChapter = bindBank($("#main"), t, r.id, r.tab, r.sub);
  if (page === "sheets") stopChapter = bindSheets($("#main"), t, { chapterTitle: chapterTitleFr });
  if (page === "chapter") {
    stopChapter = bindChapter(r.id, t, fmt);
    if (last !== r.id || !seen.has(r.id)) {
      last = r.id;
      seen.add(r.id);
      save();
    }
  }
  if (page === "workshop") stopChapter = bindWorkshop($("#main"),t,lang);
  if (page === 'topics') stopChapter = bindDiscovery($('#main'),discovery,r.id,r.tab,t);
  if (page === 'history') stopChapter = bindHistory($('#main'),r.id,t,discovery);
  stopViews.push(observeSvgNavigation($("#main"), "svg.act-svg, #quadratic-graph svg",lang));
  if (page === "library") mountLibrary($("#main"), {lang,id:r.id});
  stopViews.push(organizePage($("#main"),t));
  installPresenting();
  syncDock(page);
  // the lists of the previous page of the same kind keep their scroll position (gallery sidebar, timelines, strips)
  restoreScrolls($("#app"), cameFrom === page ? keptScrolls : null);
  lastPage = page;
}
function mountContext(main, hash) {
  if (!main) return () => {};
  const slot = document.createElement("div");
  main.appendChild(slot);
  let gone = false;
  let filled = null;
  // the related box leaves out what the page already links, so it asks for these links first (mountRelated)
  const fill = main.fillContext = () => filled ||= Promise.all([load("content"), load("discovery")]).then(() => {
    if (gone || !slot.isConnected) return;
    const context = discoveryContext(liveDiscovery(discoveryIndex({ labs, challenges, chapters })), hash, t);
    const box = document.createElement("template");
    box.innerHTML = context || "";
    box.content.querySelectorAll('a[href^="#"]').forEach(a => { if (!isLiveHash(a.getAttribute("href"))) a.remove(); });
    slot.replaceWith(box.content);
  }).catch(() => { slot.remove(); });
  const stop = whenNear(main, slot, fill);
  return () => { gone = true; stop(); };
}
// The in-class dock (dock.js) is loaded only once the device remembers the En classe mode: students never download it.
let dockApi = null;
function syncDock(page) {
  if (!dockApi && teacherState.getMode() !== "classe") { document.documentElement.classList.remove("has-dock"); return; }
  if (dockApi) { dockApi.update(page); return; }
  import("./dock.js").then(m => { dockApi = dockApi || m.mountDock({ state: teacherState, pair, getPage: () => document.body.dataset.page || "" }); dockApi.update(document.body.dataset.page || ""); }).catch(() => {});
}
// The teacher dashboard is loaded on demand: students never download it.
const teacherLoading = () => `<main id="main" class="page teacher-page" tabindex="-1"><h1>${pair("Espace professeur", "Teacher area")}</h1><p role="status">${pair("Chargement…", "Loading…")}</p></main>`;
const modeLoading = title => `<main id="main" class="page teacher-page" tabindex="-1"><h1>${title}</h1><p role="status">${pair("Chargement…", "Loading…")}</p></main>`;
// #prepare, #quick, #relax and #review are loaded on demand like the dashboard.
function mountMode(main, kind) {
  let stop = () => {}, gone = false;
  import(kind === "prepare" ? './prepare-page.js' : kind === "quick" ? './quick-seance-page.js' : kind === "review" ? './review-page.js' : './relax-page.js').then(async m => {
    if (gone) return;
    const done = await (kind === "prepare" ? m.mountPreparePage : kind === "quick" ? m.mountQuickSeance : kind === "review" ? m.mountReviewPage : m.mountRelaxPage)(main, { t, state: teacherState, isGone: () => gone });
    stop = done || stop;
    if (gone) stop();
  }).catch(() => { if (!gone) main.innerHTML = `<h1>${pair("Page indisponible", "Page unavailable")}</h1><p role="alert">${pair("La page n’a pas pu se charger. Recharge-la.", "The page could not load. Reload it.")}</p>`; });
  return () => { gone = true; stop(); };
}
const searchLoading = () => `<main id="main" class="page teacher-page rs-page" tabindex="-1"><h1>${pair("Rechercher", "Search")}</h1><p role="status">${pair("Chargement…", "Loading…")}</p></main>`;
// The "S'entraîner" section of an experiment or an exhibit (practice/page-practice.js): a placeholder before the related box,
// filled by a dynamic import only when it nears the viewport; no item, no section.
function mountPracticeSlot(main, key) {
  if (!main) return () => {};
  const slot = document.createElement("div");
  slot.className = "practice-slot"; slot.dataset.practiceSlot = "";
  main.appendChild(slot);
  let gone = false, observer = null;
  const load = () => {
    observer?.disconnect(); observer = null;
    import("./practice/page-practice.js").then((m) => { if (!gone && slot.isConnected) m.fillPracticeSlot(slot, { key, lang }); }).catch(() => { slot.remove(); });
  };
  if (typeof IntersectionObserver !== "function") setTimeout(load, 1500);
  else { observer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) load(); }, { rootMargin: "600px" }); observer.observe(slot); }
  return () => { gone = true; observer?.disconnect(); };
}
// The "related resources" box: a placeholder at the end of the page, filled by related-box.js (which carries the whole index)
// only when it comes near the viewport. A chapter waits for its content first, so the page is not short when the box decides.
function mountRelated(main, hash) {
  if (!main) return () => {};
  main.insertAdjacentHTML("beforeend", '<div class="related-slot" data-related-slot></div>');
  const slot = main.querySelector("[data-related-slot]");
  let gone = false;
  const stop = whenNear(main, slot, () => {
    Promise.resolve(main.fillContext?.()).then(() => import("./related-box.js")).then((m) => { if (!gone && slot.isConnected) m.fillRelatedBox(slot, { main, hash, t }); }).catch(() => { slot.remove(); });
  });
  return () => { gone = true; stop(); };
}
// Calls `load` once, when `slot` (at the end of a page) comes near the viewport. A chapter waits for its content first,
// so the page is not short when the boxes decide. Returns what stops watching.
function whenNear(main, slot, load) {
  let gone = false, observer = null, mutations = null, timer = 0;
  const watch = () => {
    if (gone) return;
    if (typeof IntersectionObserver !== "function") { timer = setTimeout(load, 1500); return; }
    observer = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { observer.disconnect(); load(); } }, { rootMargin: "400px 0px" });
    observer.observe(slot);
  };
  const seq = main.querySelector("#chapter-sequence");
  if (seq && seq.getAttribute("aria-busy") !== "false") {
    mutations = new MutationObserver(() => { if (seq.getAttribute("aria-busy") === "false") { mutations.disconnect(); mutations = null; clearTimeout(timer); watch(); } });
    mutations.observe(seq, { attributes: true, attributeFilter: ["aria-busy"] });
    timer = setTimeout(() => { mutations?.disconnect(); mutations = null; watch(); }, 8000);
  } else watch();
  return () => { gone = true; observer?.disconnect(); mutations?.disconnect(); clearTimeout(timer); };
}
function mountSearch(main, query) {
  let stop = () => {}, gone = false;
  import('./resource-search.js').then(m => {
    if (gone) return;
    main.outerHTML = m.searchPageMarkup(t);
    const fresh = $("#main");
    let q = ""; try { q = query ? decodeURIComponent(query) : ""; } catch {}
    stop = m.mountSearchPage(fresh, { t, state: teacherState, query: q });
  }).catch(() => { if (!gone) main.innerHTML = `<h1>${pair("Rechercher", "Search")}</h1><p role="alert">${pair("La recherche n’a pas pu se charger. Recharge la page.", "Search could not load. Reload the page.")}</p>`; });
  return () => { gone = true; stop(); };
}
function mountTeacher(main) {
  let stop = () => {}, gone = false;
  import('./teacher-dashboard.js').then(async m => {
    if (gone) return;
    const done = await m.mountTeacherDashboard(main, { t, state: teacherState, isGone: () => gone });
    stop = done || stop;
    if (gone) stop();
  }).catch(() => {
    if (!gone) main.innerHTML = `<h1>${pair("Espace professeur", "Teacher area")}</h1><p role="alert">${pair("Le tableau de bord n’a pas pu se charger. Vérifie la connexion, puis recharge la page.", "The dashboard could not load. Check the connection, then reload the page.")} <a href="#home" data-set-entry="student">${pair("Accueil élèves", "Student home")}</a></p>`;
  });
  return () => { gone = true; stop(); };
}
function bindCommon() {
 const syncCourseLinks=()=>document.querySelectorAll('[data-course-page]').forEach(a=>{const c=currentCourse();a.href=link(a.dataset.coursePage,c);});
 window.addEventListener('mx-course-change',syncCourseLinks);
 stopViews.push(()=>window.removeEventListener('mx-course-change',syncCourseLinks));
 const navButton=$(".nav-toggle"), nav=$("#primary-nav");
 // on a phone the tabs of a section slide on one row: bring the current one into view
 const row=$(".subnav-inner"), here=row?.querySelector('[aria-current="page"]');
 if(here&&row.scrollWidth>row.clientWidth) row.scrollLeft=here.offsetLeft-(row.clientWidth-here.offsetWidth)/2;
 stopViews.push(installHoverDetails());
 const closeMenu=()=>{navButton.setAttribute("aria-expanded","false");nav.classList.remove("is-open");};
 navButton.addEventListener("click",()=>{const open=navButton.getAttribute("aria-expanded")!=="true";navButton.setAttribute("aria-expanded",String(open));nav.classList.toggle("is-open",open);});
 $(".topbar").addEventListener("keydown",e=>{if(e.key==="Escape"&&navButton.getAttribute("aria-expanded")==="true"){closeMenu();navButton.focus();}});

  $("[data-theme-toggle]")?.addEventListener("click", () => {
    toggleTheme();
    homeFigure?.retheme();
    const dark = currentTheme() === "nuit";
    const label = inChosenLanguage(() => dark ? pair("Passer au thème clair", "Switch to light theme") : pair("Passer au thème sombre", "Switch to dark theme"));
    const button = $("[data-theme-toggle]");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.innerHTML = icon(dark ? "sun" : "moon", 22);
  });
  document.querySelectorAll("[data-lang]").forEach((b) =>
    b.addEventListener("click", () => {
      preferredLang = b.dataset.lang;
      lang = preferredLang;
      save();
      render();
      const selected = $(`[data-lang="${lang}"]`);
      (selected?.offsetParent ? selected : $(".nav-toggle"))?.focus();
    }),
  );
}
// The gallery page of one exhibit: the exhibit itself (lab-objects.js), what to try, a question, the history box and the
// reading paths. The guided experiments of the laboratory are in lab/ (mountExperiment); nothing here draws a chart.
function galleryDetail(id) {
  const pool = labs.filter((x) => x.custom), lab = pool.find((x) => x.id === id) || pool[0];
  currentLab = lab.id;
  const s = state(lab), art = articleOf(lab.id);
  const content = ` <main id="main" class="lab-main${art ? " lab-main-article" : ""}" tabindex="-1"><div class="breadcrumb">${pair("La galerie", "The gallery")}<span>/</span>${t(lab.group)}</div><div class="lab-heading"><div><h1>${t(lab.title)}</h1>${art ? "" : `<p>${t(lab.intro)}</p>`}</div>${art ? "" : `<span class="level">${t(lab.level)}</span>`}</div>
 <div class="workbench${lab.layout === "exhibit" ? " workbench-exhibit" : art ? " workbench-article" : ""}"><section class="experiment" data-fs-target aria-label="${pair("Expérience interactive", "Interactive experiment")}"><div class="experiment-top"><span class="eyebrow">${art ? pair("Figure interactive", "Interactive figure") : pair("À toi d’expérimenter", "Your turn to experiment")}</span><span class="experiment-actions">${fullscreenButton(pair)}<button id="reset" class="text-button">${pair("Réinitialiser", "Reset")}</button></span></div>${relatedChapters(lab.id, t)}<div id="object-stage" class="object-stage" data-object="${lab.id}"></div></section>
 ${art ? "" : `<aside class="learning"><div class="learning-label"><span aria-hidden="true">◷</span> ${pair("Temps d’apprentissage", "Learning time")} <span>${lab.duration} min</span></div><h2>${pair("De l’intuition à l’idée", "From intuition to insight")}</h2><p class="prereq"><strong>${pair("Avant de commencer", "Before you begin")}</strong><br>${t(lab.prereq)}</p><p class="muted">${pair("Les mesures affichées sont arrondies. Des essais suggèrent une conjecture ; un argument général établit une preuve.", "Displayed measurements are rounded. Examples suggest a conjecture; a general argument establishes a proof.")}</p><ol class="steps">${lab.steps.map((x) => `<li>${t(x)}</li>`).join("")}</ol>${lab.reasoning ? `<div class="reasoning"><details><summary>${pair("Comparer avec un argument", "Compare with an argument")}</summary><p><strong>${pair("Conjecture", "Conjecture")}</strong> ${t(lab.reasoning.conjecture)}</p><p><strong>${pair("Justification", "Justification")}</strong> ${t(lab.reasoning.proof)}</p><p>${t(lab.reasoning.transfer)}</p></details></div>` : ""}${lab.answer === undefined ? `<div class="checkpoint checkpoint-open"><span class="eyebrow">${pair("La question", "The question")}</span><p class="open-question">${t(lab.quiz)}</p><p class="muted">${pair("Le site ne vérifie pas ta réponse : cherche avec l’expérience, discutes-en, puis compare.", "The site does not check your answer: explore with the experiment, talk it over, then compare.")}</p><details class="explain-open"><summary>${pair("Comprendre la réponse", "Understand the answer")}</summary><div class="sol-host" data-explain="${lab.id}"></div><details class="written"><summary>${pair("Version écrite", "Written version")}</summary><p>${t(lab.explain)}</p></details></details></div>` : `<div class="checkpoint"><span class="eyebrow">${pair("Le petit déclic", "Check your understanding")}</span>${Object.keys(lab.quizState || {}).length ? `<button id="quiz-preset" class="secondary">${pair("Régler l’expérience pour cette question", "Set the experiment for this question")}</button>` : ""}<form id="lab-quiz"><label for="quiz-answer">${t(lab.quiz)}</label><div class="answer-row"><input id="quiz-answer" name="answer" type="text" inputmode="text" autocomplete="off" placeholder="${pair("Ta réponse", "Your answer")}" required value="${esc(s.answer)}"><button class="primary" type="submit">${pair("Vérifier", "Check")}</button></div></form><p id="quiz-feedback" class="feedback ${s.result === true ? "success" : ""}" role="status">${s.result === true ? pair("Bien vu ! ", "That’s right! ") + t(lab.explain) : s.result === false ? pair("Pas encore. Reprends l’expérience et essaie à nouveau.", "Not yet. Revisit the experiment and try again.") : ""}</p><details class="explain-comic"><summary>${pair("Comprendre la réponse", "Understand the answer")}</summary><div class="sol-host comic-host" data-comic-explain></div><p>${t(lab.explain)}</p></details>`}</div></aside>`}</div>${art ? articleHtml(lab, art, t, pair) : ""}
 ${art ? `<section class="art-sources"><h2>${pair("Pour approfondir", "Further reading")}</h2><p><a href="${lab.source}" target="_blank" rel="noopener noreferrer">${lab.sourceLabel ? t(lab.sourceLabel) : lab.source.includes("mathshistory.st-andrews.ac.uk") ? pair("En savoir plus · MacTutor (anglais)", "Read more · MacTutor") : pair("Source et explications", "Source and explanation")} <span class="sr-only">${pair("(nouvel onglet)", "(new tab)")}</span></a></p></section>` : `<section class="history"><div class="history-icon" aria-hidden="true">H</div><div class="history-title"><span class="eyebrow">${art ? pair("Histoire", "History") : pair("Repère historique", "History box")}</span><h2>${t(lab.history)}</h2></div><div><p>${t(lab.story)}</p><a href="${lab.source}" target="_blank" rel="noopener noreferrer">${lab.sourceLabel ? t(lab.sourceLabel) : lab.source.includes("mathshistory.st-andrews.ac.uk") ? pair("En savoir plus · MacTutor (anglais)", "Read more · MacTutor") : pair("Source et explications", "Source and explanation")} <span class="sr-only">${pair("(nouvel onglet)", "(new tab)")}</span></a></div></section>`}${art ? "" : galleryContext(lab.id, pair)}${readAlso(link("gallery", lab.id), lab.links, t)}</main>`;
  const groups=[...new Set(pool.map(x=>t(x.group)))].map(label=>({label:[label,label],items:pool.filter(x=>t(x.group)===label).map(x=>({id:x.id,href:link('gallery',x.id),title:x.short||x.title}))}));
  return withEntryNav(content,{t,label:['Curiosités','Curiosities'],title:['La galerie','The gallery'],groups,current:lab.id});
}
// The vector symbol (combining arrow) is missing from the maths font: show a plain arrow.
const glyph = (symbol) => (symbol.includes("\u20d7") ? "→" : symbol);
function bindGallery() {
  const lab = labs.find((x) => x.id === currentLab), s = state(lab);
  $("#lab-picker")?.addEventListener("change", e => { location.hash = link("gallery", e.target.value); });
  // Open question: the animated explanation is loaded and mounted the first time "Comprendre la réponse" is opened.
  const explainHost = $("[data-explain]");
  $(".explain-open")?.addEventListener("toggle", async (e) => {
    if (!explainHost) return;
    if (!e.target.open) { explainHost.__solution?.stop(); return; }
    if (!explainHost.__solution) {
      const { mountExplainer } = await import("./gallery/curiosity-explainers.js");
      if (!explainHost.isConnected) return;
      explainHost.__solution = mountExplainer(explainHost.dataset.explain, explainHost, { lang, reduced: reducedMotion });
    }
    explainHost.__solution?.start();
  });
  if (explainHost && !$(".explain-open")) import("./gallery/curiosity-explainers.js").then(({ mountExplainer }) => {
    if (!explainHost.isConnected) return;
    explainHost.__solution = mountExplainer(explainHost.dataset.explain, explainHost, { lang, reduced: reducedMotion });
  });
  // An article without an animated explanation shows its lead as a cartoon at the board (mounted, not started)
  const articleComic = $("[data-comic-article]");
  if (articleComic) import("./challenges/common/comic.js").then(({ mountComic, hasFormulas }) => {
    const art = articleOf(lab.id);
    if (!articleComic.isConnected || !art) return;
    const lead = [art.lead.map((x) => x[0]).join(" "), art.lead.map((x) => x[1]).join(" ")];
    if (!hasFormulas(lead)) return;   // prose only: the section stays hidden
    articleComic.closest(".art-cartoon").hidden = false;
    const picture = (cv) => import("./home-art.js").then(({ mountArt }) => { if (cv.isConnected) articleComic.__art = mountArt(cv, lab.id); });
    articleComic.__solution = mountComic(lead, articleComic, { lang, reduced: reducedMotion, picture });
  });
  // "Comprendre la réponse" of a checked curiosity: the written explanation played as a short cartoon at the board
  const comicHost = $("[data-comic-explain]");
  $(".explain-comic")?.addEventListener("toggle", async (e) => {
    if (!comicHost) return;
    if (!e.target.open) { comicHost.__solution?.stop(); return; }
    if (!comicHost.__solution) {
      const { mountComic, hasFormulas } = await import("./challenges/common/comic.js");
      if (!comicHost.isConnected || !hasFormulas(lab.explain)) return;
      comicHost.__solution = mountComic(lab.explain, comicHost, { lang, reduced: reducedMotion });
    }
    comicHost.__solution?.start();
  });
  $("#quiz-preset")?.addEventListener("click", () => {
    Object.assign(s, lab.quizState);
    render();
    $("#quiz-preset").focus();
  });
  $("#reset")?.addEventListener("click", () => {
    delete states[lab.id];
    state(lab);
    render();
    $("#reset").focus();
  });
  $("#quiz-answer")?.addEventListener("input", (e) => (s.answer = e.target.value));
  $("#lab-quiz")?.addEventListener("submit", (e) => {
    e.preventDefault();
    s.result = isAnswer(s.answer, lab.answer, lab.tolerance ?? 1e-6);
    if (s.result) {
      completed.add(lab.id);
      save();
      const active = $(".lab-link.selected");
      if (active && !$(".check", active)) active.insertAdjacentHTML("beforeend", `<span class="check" aria-label="${pair("Question réussie", "Check completed")}">✓</span>`);
    }
    $("#quiz-feedback").textContent = s.result
      ? pair("Bien vu ! ", "That’s right! ") + t(lab.explain)
      : pair(
          "Pas encore. Compare les valeurs et l’argument. Tu peux écrire une fraction, comme 1/3.",
          "Not yet. Compare the values and the argument. You can enter a fraction, such as 1/3.",
        );
    $("#quiz-feedback").classList.toggle("success", s.result);
    illuminateFeedback($("#quiz-feedback"), reducedMotion);
  });
}
function challengePage(id) {
  const c = challenges.find((x) => x.id === id);
  if (c) {
    // the list of challenges, grouped by topic, beside the open one
    const groups = [];
    for (const x of challenges) { const key = x.topic[0]; let g = groups.find((y) => y.key === key); if (!g) groups.push((g = { key, label: x.topic, items: [] })); g.items.push({ id: x.id, href: link("challenges", x.id), title: x.title }); }
    return withEntryNav(challengeDetail(c), { t, label: ["Défis", "Challenges"], title: ["Les défis", "The challenges"], groups, current: c.id });
  }
  const filtered = challenges.filter(
    (x) => challengeFilter === "all" || x.type === challengeFilter,
  );
  // Two shelves: challenges whose classic statement asks for a number (the site checks it), and open challenges, whose
  // classic statement asks for a proof, a construction or a yes/no with a reason (the site does not check them).
  const checked = challenges.filter((x) => !VARIANTS[x.id]?.open), isOpen = (x) => Boolean(VARIANTS[x.id]?.open);
  const card = (x) => `<a class="challenge-card" href="${link("challenges", x.id)}"><div class="card-top"><span class="tag ${x.type}">${x.type === "play" ? pair("Récréatif", "Recreational") : pair("Olympiade", "Olympiad")}</span><span class="card-number">${String((isOpen(x) ? challenges.filter(isOpen) : checked).indexOf(x) + 1).padStart(2, "0")}</span></div><span class="challenge-motif" aria-hidden="true">${challengeIcon(x.id)}</span><h2>${t(x.title)}</h2><p>${t(x.topic)}</p><div class="card-bottom"><span>${"●".repeat(x.difficulty)}${"○".repeat(3 - x.difficulty)} <span class="sr-only">${pair("Difficulté", "Difficulty")} ${x.difficulty}/3</span></span><span>${completed.has(x.id) && !isOpen(x) ? pair("✓ Réponse trouvée", "✓ Answer found") : x.minutes + " min"}</span></div></a>`;
  const shelf = (id, title, note, items) => items.length ? `<section class="challenge-shelf" aria-labelledby="${id}"><h2 id="${id}" class="shelf-title">${title}</h2><p class="muted shelf-note">${note}</p><div class="challenge-grid">${items.map(card).join("")}</div></section>` : "";
  return `<main id="main" class="page" tabindex="-1"><div class="page-heading"><div><h1>${pair("À chaque problème, une découverte.", "A discovery in every problem.")}</h1><p>${pair("Prends un crayon. Essaie une idée. La solution animée t’attend quand tu as cherché.", "Grab a pencil. Try an idea. The animated solution is waiting once you have tried.")}</p></div><div class="progress-badge"><strong>${checked.filter((x) => completed.has(x.id)).length} / ${checked.length}</strong><span>${pair("réponses trouvées", "answers found")}</span></div></div><div class="filter-row" role="group" aria-label="${pair("Type de défi", "Challenge type")}">${[
    ["all", "Tous les défis", "All challenges"],
    ["play", "Maths récréatives", "Recreational maths"],
    ["olympiad", "Esprit olympiade", "Olympiad thinking"],
  ]
    .map(
      ([v, fr, en]) =>
        `<button class="filter" data-filter="${v}" aria-pressed="${challengeFilter === v}">${pair(fr, en)}</button>`,
    )
    .join(
      "",
    )}</div>${shelf("shelf-checked", pair("Défis à réponse", "Challenges with an answer"), pair("Le problème demande un nombre : tape-le, le site te dit si c’est juste. Reste à le justifier.", "The problem asks for a number: type it and the site tells you whether it is right. Then justify it."), filtered.filter((x) => !isOpen(x)))}${shelf("shelf-open", pair("Défis ouverts", "Open challenges"), pair("Ici on démontre, on construit, on explique : le site ne vérifie rien. Cherche seul ou à plusieurs, puis regarde la solution animée.", "Here you prove, build, explain: the site checks nothing. Work alone or with others, then watch the animated solution."), filtered.filter(isOpen))}<p class="editorial-note">${pair("Problèmes classiques, posés comme dans leur énoncé d’origine. « Esprit olympiade » désigne le type de raisonnement, pas une provenance officielle. Une réponse numérique ne remplace pas une preuve.", "Classic problems, asked as in their original statement. “Olympiad thinking” describes the reasoning style, not official contest provenance. A numerical answer does not replace a proof.")}</p></main>`;
}
// Parameters of the variation currently shown, per challenge (kept while the visitor browses; not stored).
const variantState = {};
const paramsOf = (id) => (variantState[id] ??= hasVariants(id) ? variantDefaults(id) : {});
const variantText = (c, q) => {
  const v = VARIANTS[c.id];
  return v ? { prompt: v.prompt(q), original: originalOf(c.id, q), answer: v.open ? null : v.answer(q), solution: v.solution(q) } : { prompt: c.prompt, original: null, answer: c.answer, solution: c.solution };
};
function variationPanel(c) {
  if (!hasVariants(c.id)) return "";
  const q = paramsOf(c.id);
  const controls = VARIANTS[c.id].params.map((prm) => prm.kind === "int"
    ? `<label class="var-field" for="var-${prm.id}"><span class="var-label">${t(prm.label)} <output data-out="${prm.id}">${c.id === "konigsberg" && q[prm.id] === 0 ? pair("0 (Königsberg)", "0 (Königsberg)") : q[prm.id]}</output></span><input type="range" id="var-${prm.id}" data-var="${prm.id}" min="${prm.min}" max="${prm.max}" step="${prm.step}" value="${q[prm.id]}"><span class="range-ends" aria-hidden="true"><span>${prm.min}</span><span>${prm.max}</span></span></label>`
    : `<div class="var-field"><label for="var-${prm.id}">${t(prm.label)}${prm.fields ? ' · ' + pair('Exemples facultatifs', 'Optional examples') : ''}</label><select id="var-${prm.id}" data-var="${prm.id}">${prm.fields ? `<option value="custom">${pair('Mes valeurs', 'My values')}</option>` : ''}${prm.options.map(([val, fr, en]) => `<option value="${val}" ${String(q[prm.id]) === String(val) ? 'selected' : ''}>${pair(fr, en)}</option>`).join('')}</select>${prm.fields ? `<div class="var-numbers">${prm.fields.map((field, i) => `<label>${t(field.label)}<input type="number" inputmode="numeric" min="${field.min}" max="${field.max}" step="1" required data-custom="${prm.id}" data-part="${i}" value="${String(q[prm.id]).split(',')[i]}"></label>`).join('')}</div><button class="secondary" type="button" data-apply="${prm.id}">${pair('Appliquer mes valeurs', 'Apply my values')}</button>` : ''}</div>`).join("");
  return `<details class="variation" aria-labelledby="variation-title"><summary id="variation-title">${pair("Modifier les données", "Change the data")}</summary><p class="muted">${pair("Choisis tes valeurs. Le problème, la solution et l’expérience suivront tes réglages.", "Choose your own values. The problem, solution and experiment will follow your settings.")}</p><div class="var-controls">${controls}</div><div class="variation-actions"><button class="text-button" id="var-random" type="button">${pair("Au hasard", "Surprise me")}</button><button class="text-button" id="var-reset" type="button">${pair("Valeurs d’origine", "Original values")}</button></div></details>`;
}
function challengeDetail(c) {
  const v = variantText(c, paramsOf(c.id));
  const open = Boolean(VARIANTS[c.id]?.open);
  return `<main id="main" class="page challenge-detail${open ? " challenge-open" : ""}" tabindex="-1" data-id="${c.id}"><a class="backlink" href="#challenges">${pair("Tous les défis", "All challenges")}</a><div class="challenge-columns"><article><span class="section-kicker">${t(c.topic)} · ${c.minutes} min</span><h1>${t(c.title)}</h1><p class="problem" id="problem">${t(v.prompt)}</p>${variationPanel(c)}${hasActivity(c.id) ? `<section class="activity" aria-labelledby="activity-title"><h2 id="activity-title">${pair("À toi d’explorer", "Explore it yourself")}</h2><div id="activity" data-activity="${c.id}"></div></section>` : ""}${open ? `<p class="open-note">${pair("Défi ouvert : le site ne vérifie pas ta réponse. Cherche, rédige, discutes-en avec d’autres, puis compare avec la solution.", "Open challenge: the site does not check your answer. Think, write it up, talk it over with others, then compare with the solution.")}</p>` : `<form id="challenge-form" data-id="${c.id}"><label for="challenge-answer">${pair("Ta réponse numérique", "Your numerical answer")}</label><div class="answer-row"><input type="text" id="challenge-answer" inputmode="text" required autocomplete="off" placeholder="${pair("Nombre ou fraction", "Number or fraction")}"><button class="primary" type="submit">${pair("Vérifier", "Check")}</button>${VARIANTS[c.id]?.impossible ? `<button class="secondary" type="button" id="challenge-impossible">${pair("Impossible", "Impossible")}</button>` : ""}</div><p id="challenge-feedback" class="feedback" role="status">${completed.has(c.id) ? pair("Tu as déjà trouvé cette réponse. Essaie maintenant de rédiger la preuve.", "You have already found this answer. Now try writing the proof.") : ""}</p></form>`}${v.original ? `<details class="original-statement"><summary>${pair("Jusqu’à la preuve", "All the way to a proof")}</summary><p class="problem original-q" id="original">${t(v.original)}</p><p class="muted">${pair("À traiter seul ou avec d’autres : le site ne vérifie pas cette partie.", "To work out alone or with others: the site does not check this part.")}</p></details>` : ""}</article></div>${readAlso(link("challenges", c.id), [], t)}<section class="solution-wide"><details class="solution"><summary>${pair("Voir la solution expliquée", "See the worked solution")}</summary>${hasSolution(c.id) ? `<div id="solution-anim" class="sol-host" data-solution="${c.id}"></div>` : ""}<details class="written" id="written-solution"><summary>${pair("Version écrite", "Written version")}</summary><div class="sol-host comic-host" id="solution-comic"></div><p id="solution-text">${t(v.solution)}</p></details><div class="extension"><strong>${pair("Pour aller plus loin", "Take it further")}</strong><p>${t(c.extension)}</p></div></details></section></main>`;
}
function bindChallenges() {
  const host = $("#activity"), solHost = $("#solution-anim"), cid = $("#main.challenge-detail")?.dataset.id;
  let stopActivity = () => {}, sol = null;
  // (Re)mount the experiment and the animated solution for the parameters now chosen.
  function mountAll() {
    stopActivity(); sol?.stop();
    const q = cid ? paramsOf(cid) : {};
    stopActivity = host ? mountActivity(host.dataset.activity, host, { lang, reduced: reducedMotion, params: q }) : () => {};
    sol = solHost ? mountSolution(solHost.dataset.solution, solHost, { lang, reduced: reducedMotion, params: q }) : null;
    if (solHost) solHost.__solution = sol;   // handle for the browser tests (seek to any frame)
    if ($(".solution")?.open) sol?.start();
  }
  // The animated solution starts the first time the worked solution is opened and stops when it is closed.
  $(".solution")?.addEventListener("toggle", (e) => (e.target.open ? sol?.start() : sol?.stop()));
  // The written version is also played as a cartoon at the board (common/comic.js), built when it is first opened and
  // rebuilt when the variation changes.
  const comicHost = $("#solution-comic");
  let comicPlayer = null;
  const comicText = () => { const c = challenges.find((x) => x.id === cid); return c ? variantText(c, paramsOf(cid)).solution : null; };
  async function mountWrittenComic() {
    comicPlayer?.stop(); comicPlayer = null;
    if (!comicHost || !$("#written-solution")?.open) return;
    const { mountComic, hasFormulas } = await import("./challenges/common/comic.js");
    const text = comicText();
    if (!comicHost.isConnected || !text || !hasFormulas(text)) return;
    comicPlayer = mountComic(text, comicHost, { lang, reduced: reducedMotion, icon: challengeIcon(cid) || "" });
    comicHost.__solution = comicPlayer;
    comicPlayer.start();
  }
  $("#written-solution")?.addEventListener("toggle", (e) => (e.target.open ? mountWrittenComic() : comicPlayer?.stop()));
  mountAll();
  const stopPress = $("#main") ? cartoonPress($("#main"), reducedMotion, "#challenge-form button, .variation-actions button") : () => {};
  const stop = () => { stopActivity(); sol?.stop(); comicPlayer?.stop(); stopPress(); };
  if (cid && hasVariants(cid)) {
    const c = challenges.find((x) => x.id === cid);
    const refresh = () => {
      const q = paramsOf(cid), v = variantText(c, q);
      $("#problem").innerHTML = t(v.prompt);
      if ($("#original") && v.original) $("#original").innerHTML = t(v.original);
      $("#solution-text").innerHTML = t(v.solution);
      if (comicPlayer) mountWrittenComic();
      if ($("#challenge-feedback")) { $("#challenge-feedback").textContent = ""; $("#challenge-feedback").classList.remove("success"); $("#challenge-answer").value = ""; }
      mountAll();
    };
    const syncControls = () => {
      const q = paramsOf(cid);
      document.querySelectorAll("[data-var]").forEach((el) => {
        el.value = q[el.dataset.var]; if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.value = 'custom';
        const o = $(`[data-out="${el.dataset.var}"]`); if (o) o.textContent = q[el.dataset.var];
      });
      document.querySelectorAll('[data-custom]').forEach((el) => { el.value = String(q[el.dataset.custom]).split(',')[Number(el.dataset.part)]; el.setCustomValidity(''); });
    };
    const read = () => { const q = {}; document.querySelectorAll("[data-var]").forEach((el) => { if (el.type !== "radio" || el.checked) q[el.dataset.var] = el.value; }); variantState[cid] = normaliseVariant(cid, q); };
    document.querySelectorAll("[data-var]").forEach((el) => {
      el.addEventListener("input", () => { const o = $(`[data-out="${el.dataset.var}"]`); if (o && el.type !== "radio") o.textContent = el.value; });
      el.addEventListener("change", () => { if (el.value === 'custom') { document.querySelector(`[data-custom="${el.dataset.var}"]`)?.focus(); return; } read(); syncControls(); refresh(); });
    });
    const applyCustom = (id) => {
      const prm = VARIANTS[cid].params.find((p) => p.id === id), fields = [...document.querySelectorAll(`[data-custom="${id}"]`)];
      fields.forEach((el) => el.setCustomValidity(''));
      const invalid = fields.find((el) => !el.checkValidity()); if (invalid) { invalid.reportValidity(); return; }
      const values = fields.map((el) => Number(el.value));
      if (prm.validate && !prm.validate(values)) { fields.at(-1).setCustomValidity(t(prm.error)); fields.at(-1).reportValidity(); return; }
      variantState[cid] = normaliseVariant(cid, { ...paramsOf(cid), [id]: values.join(',') }); syncControls(); refresh();
    };
    document.querySelectorAll('[data-apply]').forEach((el) => el.addEventListener('click', () => applyCustom(el.dataset.apply)));
    document.querySelectorAll('[data-custom]').forEach((el) => {
      el.addEventListener('input', () => { el.setCustomValidity(''); $(`[data-var="${el.dataset.custom}"]`).value = 'custom'; });
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyCustom(el.dataset.custom); } });
    });
    $("#var-random")?.addEventListener("click", () => { variantState[cid] = randomParams(cid); syncControls(); refresh(); $("#var-random").focus(); });
    $("#var-reset")?.addEventListener("click", () => { variantState[cid] = variantDefaults(cid); syncControls(); refresh(); $("#var-reset").focus(); });
  }
  document.querySelectorAll("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      challengeFilter = b.dataset.filter;
      render();
      $(`[data-filter="${challengeFilter}"]`).focus();
    }),
  );
  // `raw` is what the learner typed, or "0" for the neutral Impossible button (only offered when the answer can be impossible).
  const check = async (raw) => {
    // the shared grader (loaded on the first answer, so the home page does not carry it) (practice/grade.js, kind number): exact fractions and decimals, the answer computed by the challenge's maths.js
    const c = challenges.find((x) => x.id === cid), vt = variantText(c, paramsOf(c.id));
    let graded;
    try { const { challengeItem, checkChallenge } = await import("./practice/challenge-practice.js"); graded = checkChallenge(challengeItem({ id: c.id, prompt: vt.prompt, answer: vt.answer, solution: vt.solution }), raw, lang); }
    catch { const ok = isAnswer(raw, vt.answer); graded = { ok, counts: true }; }   // an answer with no exact fraction keeps the earlier check
    const correct = graded.ok;
    if (correct) {
      completed.add(c.id);
      save();
    }
    $("#challenge-feedback").textContent = correct
      ? pair(
          "C’est la bonne valeur. Maintenant, justifie-la : la solution t’aide à comparer ton raisonnement.",
          "That is the correct value. Now justify it: use the solution to compare your reasoning.",
        )
      : pair("Pas encore.", "Not yet.") + (!graded.counts && graded.error ? " " + graded.error : "");
    $("#challenge-feedback").classList.toggle("success", correct);
    illuminateFeedback($("#challenge-feedback"), reducedMotion);
  };
  $("#challenge-form")?.addEventListener("submit", (e) => { e.preventDefault(); check($("#challenge-answer").value); });
  $("#challenge-impossible")?.addEventListener("click", () => { $("#challenge-answer").value = ""; check("0"); });
  return stop;
}

$(".skip").addEventListener("click", e => {
  e.preventDefault();
  $("#main")?.focus();
  $("#main")?.scrollIntoView({ block: "start" });
});
window.addEventListener("hashchange", () => {
  const settle = () => { $("#main")?.focus({ preventScroll: true }); window.scrollTo(0, 0); };
  const drawn = render();
  if (drawn) drawn.then(settle); else settle();
});
installEntrySwitch($("#app"), teacherState);
// A change of audience redraws the home at once (the link may point to the page already open); elsewhere the header
// is enough, and a page that owns its state (the dashboard) is left alone.
window.addEventListener("mx-teacher-change", e => {
  if (e.detail?.kind !== "entry") return;
  if (route().page === "home") render();
  else { const bar = $("#app .topbar .audience-menu"); if (bar) { const box = document.createElement("div"); box.innerHTML = header(route().page); const fresh = box.querySelector(".audience-menu"); if (fresh) bar.replaceWith(fresh); } }
});
// The profile menu opens inside the window: the tools row moves with the width and the text size (left under the brand
// on a phone, right of the brand elsewhere), so the list is placed when it opens, from its button, never off screen.
document.addEventListener("toggle", e => {
  const m = e.target; if (!m.matches?.(".audience-menu") || !m.open) return;
  const list = m.querySelector(".audience-list"), box = m.getBoundingClientRect(), w = list.offsetWidth, gap = 12;
  const left = Math.max(gap, Math.min(box.right - w, window.innerWidth - gap - w));   // right-aligned when it fits
  list.style.right = "auto"; list.style.left = `${Math.round(left - box.left)}px`;
}, true);
// The profile menu closes on a choice, on Escape and on a click outside.
document.addEventListener("click", e => { const m = $(".audience-menu[open]"); if (m && (!m.contains(e.target) || e.target.closest("a"))) m.open = false; });
// "/" or Ctrl/Cmd+K opens the search from any page (not while typing in a field): finding a resource again is one key away.
document.addEventListener("keydown", e => {
  const typing = e.target.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']");
  if ((e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
    e.preventDefault();
    const box = document.querySelector(".rs-q input[type=search]");
    if (box) box.focus(); else location.hash = "#search";
  }
});
document.addEventListener("keydown", e => { const m = e.key === "Escape" && $(".audience-menu[open]"); if (m) { m.open = false; m.querySelector("summary").focus(); } });
$("#app").addEventListener("click", e => { const a = e.target.closest?.("[data-teacher-mode]"); if (a) teacherState.setMode(a.dataset.teacherMode); });
// A teacher who chose the dashboard lands on it when opening the site without a destination.
{ const landing = landingHash(location.hash, teacherState.getEntry()); if (landing) history.replaceState(null, "", landing); }
await render();
installOffline();

// Optional browser-standard agent access; ordinary browsers need no polyfill or service.
if (document.modelContext?.registerTool) {
  const lifecycle = new AbortController();
  const register = (tool) => {
    try {
      Promise.resolve(
        document.modelContext.registerTool(tool, { signal: lifecycle.signal }),
      ).catch(() => {});
    } catch {}
  };
  register({
    name: "list_math_experiments",
    description: "List the available mathematics experiments.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
    execute: async () => { await load("content"); return labs.map((l) => ({ id: l.id, title: t(l.title) })); },
  });
  register({
    name: "configure_math_experiment",
    description:
      "Open an experiment and optionally set its numeric sliders. This does not submit a learning answer.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        values: { type: "array", items: { type: "number" } },
      },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false },
    execute: async (input) => {
      await load("content");
      const l = labs.find((x) => x.id === input?.id);
      if (!l) throw new Error("Unknown experiment");
      if (input.values !== undefined) {
        if (
          !Array.isArray(input.values) ||
          input.values.length !== l.params.length ||
          input.values.some(
            (v, i) =>
              !Number.isFinite(v) ||
              v < l.params[i][1] ||
              v > l.params[i][2] ||
              Math.abs(
                (v - l.params[i][1]) / l.params[i][3] -
                  Math.round((v - l.params[i][1]) / l.params[i][3]),
              ) > 1e-7,
          )
        )
          throw new Error("Invalid slider values");
        state(l).values = [...input.values];
        state(l).bins = null;
        state(l).trials = 0;
      }
      history.replaceState(null, "", link("lab", l.id));
      await render();
      $("#main")?.focus({ preventScroll: true });
      return { id: l.id, values: state(l).values };
    },
  });
  window.addEventListener("pagehide", () => lifecycle.abort(), { once: true });
}
