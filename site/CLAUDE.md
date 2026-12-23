# site/: module index

Hand-written web source. `make site` copies it into `dist/` (this file excepted) and rewrites the import maps in
`index.html` and `slides/player.html`. Never edit `dist/`. Plain ES modules, no bundler, no framework. Every user-visible
string is a pair `[French, English]` or `pair(fr, en)` / `t(fr, en)`. No em or en dashes in copy.

Pick the row of your feature and open only its files. One-line descriptions are the first comment of each file.

## Shell (every page)

| File | Holds |
|---|---|
| `index.html` | page skeleton, theme bootstrap, generated import map (do not edit the map) |
| `js/app.js` | router and page shell; each page imports its own code on first use (`LOADERS`, `needs`: add a new page there, never as a static import; `#app[aria-busy]` while downloading): `route()`, `link()`, `header()` (nav), `footer()`, `render()` (route validity and dispatch), `bindCommon()`; experiment pages mount `js/lab/` (`render()` dispatch, `mountExperiment`); the gallery page of one exhibit (`galleryDetail`, `bindGallery`), challenge and pathway pages |
| `js/site-map.js` | pure: the one map of the navigation: `SECTIONS` (Cours, Exercices, Explorer, Lire, Enseigner; each tab once, with one sentence in both languages), `TAB_OF`, `sectionOfPage`, `isHubPage`; read by `header()` and the hub pages, tested by `tests/site-map.test.mjs`; to move a page between sections edit it here only |
| `js/hubs.js` | `hubPage`: the hub page of a section (`#practice`, `#explore`, `#read`, `#teach`), one card per tab with its sentence |
| `styles/browse.css` | browsing layer loaded last: hub cards, the home with two doors, class picker, footer site map |
| `js/navigation-state.js` | one validated, device-local class preference shared across home, courses, practice, slides and classroom generators |
| `js/teacher-state.js` | device-local teacher state (`mx-teacher-*`): entry choice, chapter beside the class, recent items (shown on the search page and, per section, on the hub pages), favorites, automatismes settings, export/import/clear, in-memory fallback with `storageStatus()`; no UI, no network |
| `js/seance-model.js` | pure séance model (no DOM, no storage): phases with default minutes, blocks, add/remove/move/minutes/print, totals against 55 min, `cleanSeance`; stored through `teacher-state.js` key `mx-teacher-seance` |
| `js/classroom-context.js` | the device's class and chapter offered to other pages: recents on open (`recentFor`, `noteOpen`), the "your class chapter" strip on lessons and exercises, remembered one-click automatismes defaults (`autoDefaults`); never a hidden filter, storage-safe |
| `js/modes.js` | pure: the three modes (preparer, classe, detente) with labels and home hashes, `modeOfRoute(page,remembered)`, `showModeBar({entry,page,full})`; no longer drawn in the header (the Enseigner section holds En classe, Préparer, Détente); still drives the in-class dock |
| `js/prepare-page.js` | `#prepare` (Préparer), loaded on demand: class and chapter selects, chapter sheet by phase (launchpad) with errors to expect (`errorsFor`), search over the shared index, the "Ma séance" builder (saved at once through `teacher-state.js`), Évaluer links; prerequisites not shown here (the chapter tab « Avant de commencer » has them) |
| `js/prepare-model.js` | pure (no DOM): phase default from item type, block from item or phase, totals wording and print list, live-link filter |
| `js/sequence-split.js` | pure and light (no generator): the split of a chapter into séances, shared by Séance rapide and the Cours tab of the chapter page: `deckItems`, `deckMinutes`, `chapterSequence` (lesson units of the deck cut in order into parts of about the same weight; opening, lesson, practice and synthesis séances; the number proposed from the deck's stated hours or its content), `seanceOfSlides`, `take`, `slideKey`, `chapterSplit` (the teacher's count and length for the chapter, else the proposal), `lessonBySeance` (each notion's statements, examples and warnings placed in their séances: the one placement used by every chapter page), `KIND_LABEL`, `lessonLine` |
| `js/quick-seance-model.js` | pure (no DOM, storage or network): a chapter as a sequence of séances: `chapterSequence` (the deck's lesson units cut in order into séances of about the same weight; opening, lesson, practice and synthesis séances; the number proposed from the deck's stated hours or its content, changeable) and `quickSeance({...,count,index})`, the complete teacher note of one séance from what the site has (place in the sequence, timed plan from `defaultSeance`, starters, correction of the previous séance's homework, activity, this séance's statements, examples, warnings and tasks from the deck, generated exercises of rising level, errors at the synthesis, exit ticket, homework from the bank); `defaultSeed` is stable across days so homework and correction match |
| `js/quick-seance-page.js` | `#quick` (Séance rapide), loaded on demand: class, chapter, length of a séance, number of séances and draw; the séances of the sequence as steps, previous and next; the note on paper (`noteHtml`), print the teacher note, the student sheet (`studentHtml`) or the whole sequence, another draw, save as Ma séance (two presses when it would replace one); count, place and draw remembered per chapter (tools key `quick`) |
| `js/relax-page.js` | `#relax` (Détente), loaded on demand with its data: five pages of the day, Surprends-moi draw, collections |
| `js/relax-model.js` | pure (no DOM): `pageOfTheDay` (seeded by date), `randomPage`, teaser from existing text, pools, live filter, collections |
| `js/review-page.js` | `#review` (Réviser), loaded on demand by `app.js`: today's session (show answer, grade 1 to 4, keyboard), choice of chapters and objectives, progress, export, import, erase; contract `docs/REVIEW.md` |
| `js/review-model.js` | pure (no DOM, storage or clock): spaced-repetition rule (SM-2, four grades, integers), day numbers, enrolment, daily order and cap, stats, export and import with merge |
| `js/review-state.js` | device storage of Réviser (`mx-review-v1`), memory fallback, damaged data set aside, event `mx-review-change` |
| `styles/review.css` | styles of `#review` |
| `js/offline.js` | registers `sw.js`, offline badge, "new version" notice with Recharger, "not available offline" notice, `?offline=off` kill switch; contract `docs/OFFLINE.md` |
| `sw.js` | the service worker: verified shell precache, runtime cache of opened content, update on request; its manifest line is written by `build/mxbuild/offline.py` |
| `js/offline-pack.js` | « Enregistrer la classe pour le hors connexion » on a class page: downloads `dist/offline/<course>.json` into a cache the worker reads, keeps saved classes up to date |
| `js/seance-paging.js` | « Une séance à la fois » on a chapter lesson: previous and next, default on a phone, remembered; printing gives everything |
| `js/teacher-entry.js` | eager and tiny: the three audiences of a device (`AUDIENCES`: visitor, student, teacher; visitor by default), `effectiveEntry`, `landingHash`, `homeHash` and the `data-set-entry` switch (`installEntrySwitch`); see docs/AUDIENCE_MODES.md |
| `js/launchpad-model.js` | pure (no DOM): the one resolution of a class and chapter to bank, slides, lesson and laboratory targets (`resolveTargets`), `launchpad({course,chapter,decks,view})` (the seven phases of `seance-model.js` with href or reason, detail and print flag; `view` 'tableau' swaps automatismes and cours for their non-projector targets) and `resolveForSeance` (resolver for `defaultSeance`) |
| `js/dock-model.js` | pure (no DOM): `dockItems({course,chapter,decks,seance,currentHash})` (the seven launch pad phases as dock items with active and disabled reason, prev and next from the saved séance or the phases) and `showDock({mode,entry,page})` (remembered mode classe, mode bar shown, tool page) |
| `js/dock.js` | the in-class dock, loaded on demand by `app.js` `syncDock` only for a device in mode classe: slim bottom bar on tool pages, collapsible (tools key `dockCollapsed`), hidden in every full-screen projection; styles in `styles/teacher.css` |
| `js/teacher-dashboard.js` | `#teacher` En classe launch pad, loaded on demand by `app.js`: class and chapter override, Projecteur / Tableau seul switch (tools key `view`, changes only the tile targets, no board scripts), one tile per phase (4 + 3), "Ma séance" one-row strip and standard-séance proposal, `quickActions` (reuses `launchpad-model.js`); folded at the bottom: recents and favorites, and device settings (automatismes defaults, start page, export, import, clear of teacher state); storage banner; no search box (the header has it) |
| `js/resource-index.js` | pure: the one search index over live resources (stable ids `type:key`, honest actions Ouvrir/Projeter/Manipuler/Imprimer, projectable/printable flags), accent/case/plural folding, FR/EN synonyms, ranking, filters (class, topic, type, projection, print), and the shared topic/relationship registry `RELATIONS` (`rel.*` ids) behind `relatedTo` (options `types`, `excludeTypes`, `excludeSameChapter`, `otherClassChapters`, `excludeHrefs`, `perType`; defaults unchanged) and the page helpers `routeBase`, `itemForRoute`, `relatedForPage`. Individual worked exercises (`exercise` type, label `Exercice corrigé`; the per-chapter `exercises` type is labelled `Exercices du chapitre`) rank fully only through their own title, never enter a relation-only match, are never siblings or related of other items, and relate to their chapter, the chapter's exercises, slides and experiments |
| `js/related-box.js` | the "Ressources liées" box of chapter, gallery exhibit and laboratory pages: `fillRelatedBox` (fed by `relatedForPage` of `resource-index.js`, so by the shared `RELATIONS` registry; no slides, no deck fetch), `relatedBoxHtml`, `shownHrefs` (nothing already linked on the page is repeated; nothing related renders nothing). Loaded by `app.js` `mountRelated` with a dynamic `import()` only when the placeholder at the end of the page nears the viewport; styles `.related-box` in `styles/pages.css` |
| `js/resource-sources.js` | wiring of the real data (discovery index, chapters, decks, bank, one `exercise:<id>` item per worked exercise through `js/exercises/bank-select.js` over the bank page's own live chapters, annales) through `isLiveHash` into `buildResourceIndex`; decks come from the caller (no index, no slide claimed) |
| `js/resource-search.js` | the search UI (`mountResourceSearch`) used by `#search` and the teacher dashboard, favorites and recents through `teacher-state.js`; styles in `styles/teacher.css` |
| `js/page-ergonomics.js` | native disclosures group classroom chapter choices, advanced settings and secondary exports without replacing controls |
| `js/ui.js` | theme choice, full-screen presenting |
| `js/icons.js` | Phosphor icon paths, `icon(name, size)` |
| `js/motion.js` | interface motion: `celebrate` and `illuminateFeedback` draw a correction mark (a tick in green, a question mark in raspberry) in the corner of a feedback box, never under reduced motion |
| `js/visible-loop.js` | the one animation loop for figures (`animationLoop`, used by `object-kit.js` `loopFor`, the exhibit kit and the mirrored room): no frames offscreen, in a hidden tab or under reduced motion; a frame returning `false` sleeps until an interaction |
| `js/device-capability.js` | what this device can afford: facts that forbid (data saver, battery, phone, no worker, no float GPU buffer), a short benchmark of the real work, memory; returns a tier (`basic` to `extreme`) with ceilings (rays, bounces, segments, trials per second); cached per session; the heavy exhibits offer choices up to the ceilings and nothing above |
| `js/illumination-farm.js`, `js/illumination-worker.js` | mirrored rooms at scale: `traceChunk` (pure), a farm of Web Workers (or inline slices) that streams chunks of segments, with a segment cap and cancellation |
| `js/entry-nav.js` | `withEntryNav`: compact previous/next navigation and a folded complete chooser for galleries, challenges, biographies, stories and errors |
| `js/scroll-memory.js` | scrollable lists (gallery sidebar, timelines, strips) keep their scroll position across the rebuild of a page of the same kind, and the current entry is scrolled into view of its list |
| `js/control-policy.js` | selectors with one choice become labels |
| `js/nav-flyout.js` | hover-open for folding menus (`installHoverDetails`); the main menu flyouts are gone (hubs replace them); desktop only, mouse only |
| `js/resource-editions.js` | exact language edition selection, available language labels and complete pack checks |
| `js/content-language.js` | language of each route (neutral pages vs curriculum pages) |
| `js/live-curriculum.js` | publication scope: the French courses and their shared resources, filtered catalogues, route and discovery scope |
| `js/data-loader.js` | `assetHref` (versioned URLs), `fetchJSON` |
| `js/catalogue-data.js` | GENERATED from `content/data/manifest.json`: courses, chapters, asset versions |
| `js/canvas-navigation.js` | camera (zoom, pan, reset) shared with the slide player |
| `js/camera3d.js` | the one orthographic 3D camera (project, unproject, view ray, constraints, turn), used by the laboratory template `space` and by `slides/widgets-3d.js` |
| `styles/tokens.css` | design tokens: font faces, colours of both themes (Jour, Nuit), shapes; the one source of the look, imported by `explorer.css` and the foundation lessons |
| `styles/explorer.css` | base elements, layout (imports `tokens.css`) |
| `styles/notebook.css` | design v9 "Seyès" layer, loaded after every other stylesheet: each page a sheet of notebook paper (blue ruling under the title, red margin), 1 px rules instead of outlines and shadows, one ink-filled main action, STIX Two titles in sentence case, chapter tabs as one scrolling row, the "where to start" note, the correction marks of `js/motion.js` (`.burst`); `docs/DESIGN_V9.md` |
| `share.png` | share image for link previews (Open Graph in `index.html`), drawn by `scripts/share-image.py` |
| `styles/pages.css` | page and component styles, challenge card colours and animations |
| `styles/timeline-standalone.css` | standalone mathematicians timeline: shared site chrome, Jour/Nuit tokens, readable portrait lanes and mobile scrolling |
| `styles/topics.css` | the topics browser (`#topics`): field menu with figures, landing tiles and the "where to start" selection (issue #22); cards stay in `pages.css` |
| `js/figure-layout.js`, `styles/figure-layout.css` | figure and console (owner, 22 November 2026): `arrangeFigure` (called by `lab-objects.js` `mountObject`) sorts every gallery exhibit into the figure and a console of controls; wide (container at least 860 px): the console beside the figure, sticky, both inside the viewport; narrow: figure, caption, console, then plots and notes (moved in the DOM so the keyboard order follows); question bands join the console when wide; the Mandelbrot panel joins it; an inset (`data-fig-inset`, the Wythoff triangle) sits in the figure's corner when wide and returns to the console when narrow; buttons with aria-pressed drawn as one choice or as toggles (`pressedKind`); the console look (one raised main action, flat equal cells, example lists as rows, transport, choice with its action) also applies to the laboratory card (`.lab2-card`) |
| `styles/exhibit.css` | the gallery exhibit layout (stage first with chips, tools, hint and zoom over the canvas, readout and legend, tabbed side panel), first used by the mirrored rooms; entries with `layout: 'exhibit'` get the full workbench width |
| `styles/ergonomics.css` | compact catalogues, grouped secondary tools, collection navigation and responsive layouts, using the existing visual tokens |
| `styles/teacher.css` | the Espace professeur dashboard (Cahier tokens only) |
| `styles/home.css` | compact class-to-chapter homepage, one quiet interactive figure and grouped secondary entrances |
| `js/fractals-data.js`, `js/fractals-page.js` | the fractal collection (`#fractals`, issue #36): `GROUPS` (2D or 3D, construction or iteration) and `FRACTALS` (name, exhibit address, what is known of the dimension: exact with its reason, published estimate, or not established), `fractalsPage` (cards reuse `intuition-card`, so each site keeps its look) |
| `js/intuition-data.js`, `js/intuition-page.js` | the collection « Les mathématiques contre l'intuition » (`#intuition`, issue #28): `ENTRIES` (claim, fact and address of each live exhibit, experiment or challenge; existing ones are linked, never copied), `SOON`, `intuitionPage`; gallery lines in `js/gallery/gallery-intuition.js` |

## Content data

| File | Holds |
|---|---|
| `js/content.js` | `labs` (the fourteen experiments are catalogue lines from `js/lab/registry.js`; `custom: true` ones are gallery objects), `challengeBase` / `challenges` (text, topic, hints) |
| `js/learning-content.js` | companion lessons on chapter pages (`guides`) |
| `js/study-guides.js` | short starting sheets (built into HTML by `scripts/build-study-guides.mjs`) |

## Error correction

| File | Holds |
|---|---|
| `js/errors-data.js` | the records: `ERRORS` (false claims with repairs, 27 with the derivation), `DERIVATIONS`, `ROUTE`, `FAMILIES`; each has `topics` (discovery) and `links` (chapters) |
| `js/errors-model.js` | pure: relations, grid with hypotheses, counterexamples, repair checks, faulty step of a derivation, `errorsFor(hash)` (reverse links); nothing is stored |
| `js/errors.js` | the page `#errors[/<id>]`: index with suggested route, test bench with sliders, diagnosis, repair choice; finished ids kept on the device only |

## Laboratory and gallery

| File | Holds |
|---|---|
| `js/lab/` | **the laboratory**: engine, shell, mount (modes `full`, `inline`, `slide`), registry (`resolveRef`), format, templates, models and one file per experiment (quadratic, trig, sequences, derivative, integral, probability, vectors, statistics, complex, line, exponential, cobweb, matrix, space-lines, fourier, tiles, euler-primes, fermat, circle-regions, buffon, bertrand); index in `js/lab/CLAUDE.md`. Also mounted by chapter pages (`chapter-sequence.js`) and by slides (`slides/widgets.js` `type: 'lab'`) |
| `js/gallery/` | **the gallery** ("Lire > Curiosités"): one `gallery-*` module per exhibit with its pure model; index in `js/gallery/CLAUDE.md` |
| `js/knot-catalogue.js` | 44 verified spatial curves (KnotInfo coordinates) used by the knot exhibit (`js/gallery/gallery-knots.js`) |
| `js/math.js` | pure maths shared by the labs (quadratic, sequences, binomial, statistics, Riemann...) |
| `js/lab-objects.js` | `mountObject`: the gallery exhibits (Galton, Reuleaux, Platonic, chaos game and more; pure maths first, then DOM) |
| `js/fractal-gl.js` | WebGL2 renderer of the Mandelbrot and Julia views: smooth escape time at device resolution, perturbation around a double-precision reference orbit (deep zooms without glitches), 2x2 supersampling at rest; the CPU path of `js/gallery/gallery-objects.js` is the fallback |
| `js/illumination-light.js`, `js/illumination-light-worker.js` | the lit floor of the mirrored rooms, pure: beams between neighbouring rays that meet the same walls (split breadth-first near corners within a budget), the grid of reflection levels (`rasterLevels`, `lightMap`), lit share and dark patches (`coverage`), wall crossings and helpers of the room editor; the worker computes `lightMap` off the page |
| `js/illumination-view.js` | the mirrored room on a canvas, shared by the gallery exhibit and the laboratory template: night scene, direct and reflected light, hatched numbered dark patches, rays (density map beyond 1,440), lamp, editor (grid snap, add, insert, drag, delete, close, curved walls, undo), zoom, keyboard |
| `js/illumination-gl.js` | GPU maps of the mirrored rooms: the float density map of very many rays (`createDensityMap`), and the older additive light map (`createLightMap`, now unused); `illumination-model.js` `trace` is the allocation-free tracer (`traceReference` is the checked original) |
| `js/knotinfo-license.txt` | MIT licence for KnotInfo coordinate assets |
| `js/platonic-explorer.js`, `js/platonic-fold.js` | Platonic solids and their folding nets |
| `js/object-kit.js` | canvas sizing, `palette()` from CSS tokens, sliders, loop |
| `js/mandelbrot-preview.js` | fixed screen-resolution, antialiased GPU card preview; blended repeating zoom, reduced-motion and CPU still fallback |
| `js/home-art.js` | live drawings of the home page and the gallery cards |
| `js/welcome.js` | the home (two doors: one button per class, teacher area; the four student sections; one interactive figure) and the gallery index (the "Curiosités" tab of Explorer) |
| `js/home-slides.js` | retained five-scene slideshow component; the home now mounts one fixed figure through welcome.js |
| `js/figure-engine.js` | canvas engine of those figures: free handles, spring easing, pan, Ctrl-wheel and pinch zoom, soft magnet, keyboard; `readouts` |
| `js/figure-scenes.js` | the five scenes (parabola, unit circle, secant to tangent, left Riemann sum, logistic cobweb), pure and tested; `SLIDES` texts in both languages |

## Generators (automatismes, worksheets, tests; the exercise bank)

Seeded and limitless: any text is a seed, the same seed gives the same series. French content (curricula), UI in both languages. Exports: print (browser), LaTeX source (pdfLaTeX, Palatino through newpx or else mathpazo; compiled by `tests/exercise-latex.test.mjs` when pdflatex is installed), standalone projection page.

| File | Holds |
|---|---|
| `js/automatismes.js` | `#automatismes` page: class, chapters (with the focus « leurs prérequis », the default, or « les chapitres eux-mêmes »), topics, levels, number, total time, order, seed; projection stage (timer, keys, full screen), print, `.tex`, projection `.html` |
| `js/worksheets.js` | `#sheets` page: worksheet, quiz (interro) or supervised test (devoir); marking scheme, subjects A and B, student and teacher versions |
| `js/exercises/engine.js` | seeded random numbers, exact fractions, LaTeX helpers (`polyTex`, `numTex`, `sqrtTex`...) |
| `js/practice/grade.js` | practice items (self-correcting answers), pure: one schema and one grader per kind (`choice`, `multi`, `number`, `numbers`, `interval`, `expression`, `order`, `match`), exact rational numbers (decimal comma or point, a/b, units, tolerance), expressions equal as functions at fixed points (never a text comparison, `form` expanded or factored, `reduced` and `full` for the reduced or fully factored shape), `validateItem` (schema) and `clarityIssues` (rubric: the text explains the item entirely, a figure needs its `data`); contract in the file's header comment |
| `js/practice/render.js` | `mountPractice(root, item, opts)`: one item as a keyboard-usable form (radios, checkboxes, text field, move buttons, selects), result said in words, retry and correction; text only through `textContent`; styles `styles/practice.css` |
| `js/practice/review-link.js` | `recordFirstAttempt`: the first counted attempt grades an objective the visitor already enrolled in Réviser (bien or raté), nothing otherwise |
| `js/practice/convert.js` | pure converter from a bank instance (`bank.js` `instance`, a starter, a worksheet part) to a practice item: four-choice (`qcm`) to `choice` with the error behind each wrong option, `Vrai ou faux` to `choice`, `trouve l'erreur` to the choice of the line, and plain answers to `number` (exact, rounded to a place named in the statement, with a safe unit), `numbers` and `interval` (Résoudre), `expression` (Développer, Factoriser, derivative); everything else is skipped with a reason (`SKIP_REASONS`, listed in HANDOFF.md); a `format` line and `expl` on every item; the answer is the last value of the printed chain, cross-checked against the other sides |
| `js/practice/bank-practice.js` | page glue: `practicable(inst)`, `mountBankPractice(host, inst, opts)` (mounts the item, "Nouvelles valeurs" draws the same generator at the same level with another seed, only the first item of a series records into Réviser); used by `bank-page.js` (quick series), `automatismes.js` (list, folded) and `worksheets.js` (folded section below the preview) |
| `js/practice/chapter-check.js` | « Tester mes connaissances » on the Exercices tab of a chapter page: `checkSeries(chapter, seed)` (pure: one converted item per bank generator of the chapter, easiest first, at most `MAX_CHECK`), `mountChapterCheck(host, chapter, opts)` (the series answered on the page, first-attempt score said in words, « Nouvelle série »; nothing stored but Réviser's usual first-attempt record); loaded on demand by `chapter-sequence.js` |
| `js/practice/errors-practice.js` | pure: the Erreurs records as practice items: `errorItems(record)`, `itemsOfRecord(id)`, `allErrorItems()`; "choose the repair" (`choice`, or `multi`) for each claim record (the right repair is the one that holds on the whole grid, each wrong one names its counterexample as `why`; the stem names the claim, the letters with their integer ranges, the hypothesis), "first false line" (`choice`) and "put the lines in order" (`order`, one constraint between consecutive lines) for each derivation; `OBJECTIVE` links an item to a Réviser generator only where one exists; mounted by `errors.js` (section "S'entraîner" of each record) |
| `js/practice/challenge-practice.js` | pure: the numeric answer of a Défi through the shared `number` grader: `exactAnswer(n)` (integer or exact fraction), `challengeItem` (statement, form of the answer, solution), `checkChallenge`; used by `app.js` `check`, the answer itself is still computed by the challenge's `maths.js` |
| `js/practice/construct.js` | pure: the kind `construct` (geometric constructions): `CONSTRUCTIONS` registry (midpoint, parallelogram, foot of the perpendicular, reflection, circumcentre, centroid and orthocentre, point on a perpendicular bisector, tangent points, rotation, homothety, incentre), each with `solve` (formula), `verify` (second, independent method: defining properties; accepts every valid answer) and `degenerate` (collinear, coincident or ill-conditioned configurations); `constructItem` builds the statement, data, format and correction from the checker; graded by `grade.js` (tolerance told in the statement) |
| `js/practice/lab-construct.js` | pure: the construction items of the laboratory and the gallery (vectors, line, matrix, similitude, Voronoi, Viviani, Dandelin...), built with `constructItem`, each with its source |
| `js/practice/lab-practice.js` | pure: the practice items of batch 4: numeric readings (`number`, tolerance and unit told in the text), orderings (`order`, constraints where steps are independent), matchings (`match`) and the constructions, each tied to an experiment (`#lab/<id>`) or an exhibit (`#gallery/<id>`) in `SOURCES`; `itemsOfExperiment`, `itemsOfExhibit`; answers computed from the maths of the experiment and recomputed another way in `tests/practice-lab.test.mjs` |
| `js/practice/page-practice.js` | `fillPracticeSlot`: the section "S'entraîner" under an experiment or an exhibit, loaded by a dynamic import from `app.js` `mountPracticeSlot` only when it nears the viewport; no item, no section |
| `js/practice/samples.js` | one or two model items per kind, bilingual, used by the tests and as the pattern for new item sets |
| `js/exercises/competencies.js` | the competency of every generator (`COMPETENCY_OF`, main first), `coverage`; pure data, imported by `bank.js`; table and rules in `docs/AUTOMATISMES_COMPETENCES.md` |
| `js/exercises/starter-visual.js` | twenty illustrated starters (vectors, lines, parabolas, scatter plot with its fitted line, graph of f′ or f″, complex plane) for Seconde, Première, Terminale, Maths expertes and STMG: the figure is data, drawn as SVG (`starterFigureHtml`: page, print, projection file) and TikZ (`starterFigureTex`); starters only (`bank.js` adds them to the starter pool, about 30 % of a series when the filters allow, never to `TEMPLATES`); competencies in `competencies.js` |
| `js/exercises/templates-entree.js` | four four-choice generators of the entry knowledge the courses assume (integer powers, elementary probability, a loop with an accumulator, the cosine in a right triangle), in the Seconde review chapter; the diagnostic check of « Avant de commencer » asks them (`diagnose` in `content/data/prerequisites.json`) |
| `js/exercises/templates-competences.js` | ten short generators for the weakest competency cells (représenter, modéliser, raisonner), each with its own class |
| `js/exercises/templates-<class>.js` | the generators of `seconde`, `premiere`, `terminale`, `expertes`, `stmg`: `make(r, level)` returns statement, answer and `ok()` that recomputes the answer another way; chapter ids are those of `manifest.json` |
| `js/exercises/templates-premiere-2.js`, `-3.js`, `-4.js`, `-5.js`, `premiere-kit.js`, `problems-premiere.js` | the second Première bank (chapters 01 to 10, at least eight generators each; `-5.js` deepens chapter 03: projection, Al-Kashi, median theorem, level lines, tangents): four-choice questions with one typical error per wrong option (`mcq`), true/false (`tf`), find-the-error (`spot`), tables of variations, contexts, level-3 exam-style items, ten seeded problems; registered in `bank.js` (`robust` redraws the rare four-choice question with two identical wrong options) |
| `js/exercises/templates-terminale-2.js`, `-3.js`, `-4.js`, `-5.js`, `terminale-kit.js`, `problems-terminale.js` | the second Terminale bank (chapters 01 to 14, at least eight generators each): four-choice questions with one typical error per wrong option, true/false, find-the-error, tables with limits, contexts, level-3 exam-style items, fourteen seeded problems; `tidy` and `tidyProblems` remove ugly typography (`\dfrac{n}{1}`, `\mathrm{e}^{1}`, `-1x`) |
| `js/exercises/templates-seconde-4.js` to `-8.js`, `seconde-kit-2.js`, `problems-seconde-3.js` | the third Seconde bank (all fifteen chapters, at least eight generators each): four-choice (`qcmNum` of `seconde-kit-2.js` on top of `mcq`), true/false, find-the-error, contexts and multi-step items, with statistics, interval and enumeration helpers; five more seeded problems |
| `js/exercises/templates-stmg-2.js`, `-3.js`, `-4.js`, `stmg-kit.js`, `problems-stmg.js` | the second STMG bank (chapters 01 to 08, at least seven generators each): suites, exponentielles, logarithme décimal, fonction inverse, ajustement affine, probabilités conditionnelles, loi binomiale, révisions (indices, TVA, taux moyen); money, percent, rounding and binomial helpers in `stmg-kit.js`; six seeded problems |
| `js/exercises/templates-expertes-2.js` to `-5.js`, `expertes-kit.js`, `problems-expertes.js` | the second Maths expertes bank (chapters 01 to 11, at least seven generators each): complex numbers (algebraic, geometric, exponential), polynomial equations, geometry, congruences, Bézout and Gauss, Fermat, matrices, graphs, Markov chains; complex, matrix, number-theory and graph helpers in `expertes-kit.js`; six seeded problems |
| `js/exercises/templates-euclid.js` | Euclid's algorithm and the extended algorithm (Maths expertes 07, Seconde 01): the extended table, the number of divisions (Fibonacci pairs, Lamé), every Bézout pair, the sign error of the extended table to find, the modular inverse (four-choice), true/false on Bézout's relation; an irreducible fraction through Euclid and the gcd by subtractions; companions of the experiments `euclid`, `bezout`, `modular`; registered in `bank.js` |
| `js/exercises/authored.js` | fixed multi-part exercises with a full correction (`ok()` checks the quoted numbers) |
| `js/exercises/problems.js` | the same kind of problem, with numbers drawn from the seed |
| `js/bank-page.js` | `#bank[/<course>[/<chapter>[/<exercise id>]]]`: the online exercise bank (a fourth segment = one worked exercise the chapter page shows: scrolled into view and its heading focused after render, never hidden by a level filter; an id the page does not show is "Page introuvable"; `bindBank` needs nothing from the search index) (rail of levels, chapter index, worked exercises with hints and folded corrections, renewable seeded problems, quick practice from the generators, print with or without corrections) |
| `js/exercises/bank-select.js` | pure, no DOM: `exercisesOf(chapter)` (the one rule of which worked exercises the bank page shows under a chapter: a seeded twin replaces its fixed twin of the same title), `shownExercises(chapterIds)`, `LEVEL` labels; imported by `bank-page.js` and `resource-sources.js` so page and search index cannot disagree |
| `js/exercises/bank.js` | registry, `instance`, `buildStarter`, `buildSheet`, marking scheme (`scalePoints`) |
| `js/exercises/export.js` | HTML, LaTeX and projection-page builders (one source string serves all three) |
| `js/math-typeset.js` | the one MathJax loader (`loadMath`, `typeset`), apart so that a page that only typesets downloads no exercise generator |
| `js/exercises/ui-kit.js` | form chips, settings kept on the device, download, print, `stepSeed` |
| `styles/generator.css` | forms, projection stage, paper preview and print rules |

To add a generator: write `make` in the class file, give it a manifest chapter, a domain and an `ok()`; `tests/exercise-bank.test.mjs` then checks it (answers, formatting, variety of at least 20 questions).

## Reading ("Lire": biographies, stories; the curiosities are the gallery)

| File | Holds |
|---|---|
| `js/reading-content.js` | biographies and stories (bilingual), each with `links` and `sources` |
| `js/biographies-major.js` | the biographies of the leading mathematicians of the people timeline (issue #15), generated from the staged private set and checked against MacTutor; `reading-content.js` adds them to `BIOGRAPHIES`, `history-data.js` `BIOGRAPHY_PEOPLE` links both ways |
| `js/reading.js` | `#biographies`, `#stories` pages; `readAlso(hash, own, t)`: the cross-link box shown on texts, curiosities and challenges (own links plus pages linking here) |

## Challenges (`js/challenges/`, one folder per challenge; index in `js/challenges/CLAUDE.md`)

| File | Holds |
|---|---|
| `js/challenges/registry.js` | the list of challenge folders (card order) and the lookups used by `app.js` and `content.js` |
| `js/challenges/<id>/` | everything about one challenge: `index.js`, `maths.js`, `activity.js`, `solution.js` (+ `view-3d.js`, `art.js`) |
| `js/challenges/common/` | shared kit, helpers, emblem frame, solution player, cartoon and 3D kits |

## Courses and resources

| File | Holds |
|---|---|
| `js/resource-library.js` | `#resources` course chooser, `chapterPage`, `bindChapter` |
| `js/prerequisite-paths.js` | pure: the prerequisites of a chapter from the concept graph (`chapterPrerequisites`: concepts required by what it teaches plus its `reactivate` list, each placed in an earlier chapter, an inherited course or the assumed entry knowledge; never one taught later), `generatorsFor`, `prerequisiteGenerators` (starters) |
| `js/prerequisite-data.js` | GENERATED by `build/mxbuild/content_index.py` from `content/data/prerequisites.json` (labels, requires, diagnose, teaches, reactivate) |
| `js/prerequisite-start.js` | the chapter tab « Avant de commencer » (`#chapter/<id>/demarrer`), loaded on demand: évaluation diagnostique (one practice item per prerequisite, level 1 of its generators, summary without marks or storage), then one reactivation card per prerequisite (where it is taught, a question to get going, lesson, exercises, laboratory), the weak ones first; link to starters on these prerequisites |
| `js/chapter-sequence.js`, `js/sequence-model.js` | chapter page tabs (`chapterTabs(id)`: the one list of tabs a chapter shows, read by the browser test) and progression built from the chapter deck; the Cours tab is grouped by séance (`coursBody`, the split of `sequence-split.js` with the count and length a teacher chose in Séance rapide, else the proposal; a notion cut between two séances keeps its address on its first part); the tab "Chercher" shows the chapter's lab references (`labBlock`: first one mounted inline, lazily, destroyed on navigation, a link per reference); a laboratory widget the deck places after a notion (`sequence-model.js` `figures`) is also mounted inside that notion of the Cours tab, lazily (`.sequence-lab`) |
| `js/visual-lessons.js` | animated companion diagrams |
| `js/library.js` | `#library` filterable resource list; chapter detail with the "Open in the laboratory" links |
| `js/pack-builder.js` | `#pack` custom pack builder, `#sources` LaTeX sources |
| `js/slides-page.js` | `#slides` deck index (HTML and lecture PDF editions) |
| `js/quadratic-workshop.js` | `#workshop/quadratic` five-stage workshop |
| `resources/document-theme.css` | style of generated HTML resource pages |
| `js/basics-page.js` | `#basics` as data: `BASICS_GROUPS` (groups of lessons), derived numbers and previous/next, `basicsPage` (grouped index and lesson page), `bindBasics` (theme and height of the iframe), `discoveryLessons` (lessons placed in the topic browser). `js/app.js` only imports it; add a lesson here |
| `resources/basics/basics-theme.css`, `resources/basics/basics-theme.js` | Shared look of every foundation lesson: imports `styles/tokens.css`, maps the lessons' interface names (`--paper`, `--mute`, `--surf`, `--b` ...) onto the site tokens, site fonts for text and headings; the script sets the theme when a lesson is opened alone (the host page sets it otherwise, `bindBasics`) |
| `resources/basics/logic-lesson.css`, `resources/basics/logic-lesson.js` | Shared look and engine of the four logic lessons: tokens, tabs, truth tables, Venn diagram of two propositions (`LX.venn2`), guided-challenge runner (`LX.quiz`, `LX.choice`), height message |
| `resources/basics/logic-propositions.html`, `.en.html` | Logic 1: propositions, connectives, truth tables, Venn link with sets. Same code in both editions, only the `TEXT-BEGIN`/`TEXT-END` table, title and `lang` differ (`tests/logic-lessons.test.mjs`) |
| `resources/basics/logic-implication.html`, `.en.html` | Logic 2: implication, converse, contrapositive, equivalence, necessary and sufficient conditions |
| `resources/basics/logic-quantifiers.html`, `.en.html` | Logic 3: quantifiers over an editable universe, two quantifiers, negation checked against all universes, counterexample game |
| `resources/basics/logic-reasoning.html`, `.en.html` | Logic 4: direct proof, contrapositive, counterexample, cases, contradiction, induction (proofs to assemble, dominoes) |
| `resources/basics/place-value.html` | Self-contained first foundation: regrouping and place-value activity; embedded by `js/app.js` |
| `resources/basics/place-value.en.html` | English interactive foundation edition, with local typography and iframe resizing |
| `resources/basics/addition.html` | Second foundation: place-value addition and animated carries in bases 2 to 16; embedded by `js/app.js` |
| `resources/basics/addition.en.html` | English interactive foundation edition, with local typography and iframe resizing |
| `resources/basics/subtraction.html` | Third foundation: subtraction with borrowing across empty columns, written subtraction, bases 2 to 16; embedded by `js/app.js` |
| `resources/basics/subtraction.en.html` | English interactive foundation edition, with local typography and iframe resizing |
| `resources/basics/fractions.html`, `resources/basics/fractions.en.html` | Seventh foundation, French and English: eight fraction activities, guided challenges, shared Cahier tokens and host theme/height synchronisation. Identical engine scripts outside the `TEXT-BEGIN`/`TEXT-END` language table, guarded by `tests/fractions.test.mjs`; edit logic in both |
| `resources/basics/sets.html` | Sixth foundation, French: sets and operations (Venn diagrams, 18 concepts, quizzes, shading practice, 15 laws); inclusion is written ⊂; embedded by `js/app.js` |
| `resources/basics/sets.en.html` | English edition of the sets lesson. The two files share all code; only the `TEXT-BEGIN`/`TEXT-END` table, the title and `lang` differ (`tests/sets-language.test.mjs` enforces it): edit the logic in both |

## Slide player (`slides/`; any change here rebuilds every deck export)

| File | Holds |
|---|---|
| `slides/player.html`, `slides/player.css`, `slides/player.js` | standalone player (1280x720 stage, steps, toolbar); the import map also lists `../js/lab/**`, `math.js`, `object-kit.js`; `player.css` carries the `.lab2-*` styles of a lab widget |
| `slides/edition-policy.js` | explicit available deck editions; curriculum default language, supported direct language requests and unavailable-edition handling |
| `slides/widgets.js` | widget registry `mount`, drawing and readout helpers; `type: 'lab'` (`mountLab`: loads `js/lab/mount.js` on demand, dark palette `LAB_PALETTE`, `uniHTML` turns the experiment's Unicode into MathJax markup) |
| `slides/widgets-2d.js`, `slides/widgets-3d.js` | 2D widgets; true 3D widgets |

## Third party

`vendor/` (MathJax, JSZip, pdf-lib; see `vendor/README.md`), `fonts/` (with licences). Do not read.


Fourier: `js/fourier-model.js` (pure signals and error), `js/fourier-links.js` (catalogue-derived triangle).

Discovery: `js/topic-registry.js` is the shared overlapping topic/subtopic registry; `js/discovery-index.js` assembles canonical records, counts, filtering and reciprocal recommendations; `js/discovery.js` renders the topic browser; `js/discovery-previews.js` supplies bounded, static illustrations of the actual named models, shared coordinates and exact topic metadata.

History: `js/history-data.js` holds sourced people and advances; `js/history.js` renders the timeline and detail routes, with `styles/history.css`; `js/history-layout.js` owns period scales and collision-free lanes; `js/history-images.js` holds image sources and licence metadata for the local WebP copies in `data/history/`; `js/reading-history-content.js` supplies the linked Galois biography.

Inference: `js/inference-content.js` shares assumptions, formal arguments and citations among six laboratories, `js/gallery/gallery-inference.js` mounts those same experiments from gallery cards; styles in `styles/inference.css`.

`js/illumination-model.js`: analytic specular reflection on segments, ellipse arcs and quadratic Bezier curves, polygon validation and unfolding. `js/illumination-presets.js`: documented Penrose, Tokarsky and Wolecki coordinate reconstructions, and three ordinary rooms (L-shaped, star, ellipse).

`js/illumination-content.js`: catalogue and sourced lesson for mirrored rooms; the gallery entry mounts `js/gallery/gallery-room.js`.

The Gömböc, two smooth exact bodies: the body of Várkonyi and Domokos 2006 (`js/gomboc-body.js`: pure, radial law R = 1 + d·ΔR, mass properties by quadrature, exact contact, `PAPER` model, previews) and a visibly shaped body found by optimisation (`js/gomboc-support.js`: pure, convex body from its support function, exact contact, mass properties by the divergence theorem; coefficients in `js/gomboc-support-data.js`, GENERATED by `scripts/optimise-gomboc.py`). `js/gomboc-rolling.js` (pure: rolling without slipping on either model, RK4, energy and diagnostics), `js/gomboc-gl.js` (WebGL2 drawing, radial or explicit mesh; the page has a CPU fallback), `js/gallery/gallery-gomboc.js` (the page: body switch, free orbit with `cam3TurnFree`, tip and push, map of the body, readouts, plot of the height of G and E/(m g) against time with events and a pinned run) and `js/gomboc-content.js` (gallery and reading text).

Fair division: `js/fair-division-content.js` holds gallery and formal reading entry points; `js/gallery/gallery-fair-division.js` mounts the same cake and goods laboratories.
Topology: `js/topology-content.js` holds tangent fields, surfaces and Banach-Tarski reading/gallery entry points; `js/gallery/gallery-topology.js` reuses the guided laboratories.

`js/dynamics-content.js` shares original sourced pendulum, three-body and logistic explanations across reading and gallery. `js/gallery/gallery-dynamics.js` mounts those same laboratory simulations in gallery entries.

## Mathematical history portrait timeline

| `resources/history/mathematicians-timeline.html` | Standalone 236-profile, bilingual portrait timeline opened from `#history/people`; shared site navigation and tokens from `styles/explorer.css`, `styles/pages.css` and `styles/timeline-standalone.css`; scrollable, touch-size portrait lanes and biography links. |

`js/exercises/authored-exams.js`: 24 original multi-part problems; target skills (`skills`) remain internal metadata. Do not render competency lists or exam-type labels in the bank, printed sheets or LaTeX exports for now.

`js/annals-bank.js`: self-hosted Bac/EAM/E3C exercises, topic/year filters, lazy statement and solution loading, local LaTeX and print exports; shared by the bank catalogue and chapter pages.
