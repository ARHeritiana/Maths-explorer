// The one map of the site's navigation (owner request, 30 November 2026: "very difficult to browse"). Pure: no DOM.
//
// Five sections, named after what a visitor came to do. The top bar names them, nothing else sits in it. Each section
// except Cours opens a hub page (#practice, #explore, #read, #teach) that lists its pages with one plain sentence each;
// a row of tabs under the bar then moves between the pages of the section the visitor is in. Cours opens the class and
// chapter list directly, because that is its one job. Every tab belongs to exactly one section (tests/site-map.test.mjs).
// Strings are [French, English]. A tab is [id, French, English, icon, description-French, description-English]; `id` is
// the route (`bank/annales` is the past-papers view of `#bank`).
export const SECTIONS = [
  { id: 'learn', label: ['Cours', 'Lessons'], icon: 'books', hub: false,
    intro: ['Ta classe, puis ton chapitre : le cours, les figures et les exercices sont au même endroit.', 'Your class, then your chapter: lesson, figures and exercises in one place.'],
    tabs: [
      ['resources', 'Chapitres', 'Chapters', 'books', 'Choisir sa classe et ouvrir un chapitre.', 'Pick your class and open a chapter.'],
      ['topics', 'Domaines', 'Topics', 'magnifying-glass', 'Parcourir les notions par domaine, tous niveaux.', 'Browse ideas by field, all levels.'],
      ['basics', 'Bases', 'Foundations', 'books', 'Reprendre les bases : numération, opérations, ensembles, logique.', 'Back to basics: numbers, operations, sets, logic.'],
    ] },
  { id: 'practice', label: ['Exercices', 'Practice'], icon: 'seal-check', hub: true,
    intro: ['S’entraîner, se corriger sur la page, réviser avant un devoir ou un examen.', 'Practise, get checked on the page, revise before a test or an exam.'],
    tabs: [
      ['bank', 'Exercices', 'Exercises', 'seal-check', 'La banque d’exercices, par classe et par chapitre.', 'The exercise bank, by class and chapter.'],
      ['automatismes', 'Automatismes', 'Starters', 'lightbulb', 'Des séries courtes pour les premières minutes de cours.', 'Short series for the first minutes of a lesson.'],
      ['review', 'Réviser', 'Review', 'arrows-clockwise', 'Revoir ce qui est à revoir, au bon moment.', 'Revisit what needs revisiting, at the right time.'],
      ['bank/annales', 'Annales', 'Past papers', 'scroll', 'Sujets du bac, E3C et EAM, avec corrigés.', 'Bac, E3C and EAM papers with solutions.'],
      ['challenges', 'Défis', 'Challenges', 'puzzle-piece', 'Des problèmes à chercher, sans limite de temps.', 'Problems to solve, no time limit.'],
    ] },
  { id: 'explore', label: ['Explorer', 'Explore'], icon: 'flask', hub: true,
    intro: ['Manipuler avant de formaliser : expériences, curiosités et idées qui surprennent.', 'Handle before you formalise: experiments, curiosities and ideas that surprise.'],
    tabs: [
      ['lab', 'Laboratoire', 'Laboratory', 'flask', 'Des expériences guidées : déplacer, prévoir, vérifier.', 'Guided experiments: move, predict, check.'],
      ['gallery', 'Curiosités', 'Curiosities', 'sparkle', 'Objets, paradoxes et belles figures à toucher.', 'Objects, paradoxes and beautiful figures to touch.'],
      ['intuition', 'Contre l’intuition', 'Against intuition', 'lightbulb', 'Quand le résultat contredit ce que l’on attendait.', 'When the result contradicts what you expected.'],
      ['fractals', 'Fractales', 'Fractals', 'sparkle', 'Zoomer sur des figures qui se répètent à l’infini.', 'Zoom into figures that repeat forever.'],
      ['errors', 'Erreurs', 'Errors', 'warning', 'Affirmations fausses, contre-exemples et réparations.', 'False claims, counterexamples and repairs.'],
    ] },
  { id: 'read', label: ['Lire', 'Read'], icon: 'book-open', hub: true,
    intro: ['Les mathématiques racontées : histoires, vies de mathématiciens et frises du temps.', 'Mathematics told as stories: tales, mathematicians’ lives and timelines.'],
    tabs: [
      ['stories', 'Histoires', 'Stories', 'scroll', 'De l’Antiquité à aujourd’hui, une idée à la fois.', 'From Antiquity to today, one idea at a time.'],
      ['biographies', 'Biographies', 'Biographies', 'user', 'La vie et l’œuvre de ceux qui ont fait les maths.', 'The lives and work of those who made maths.'],
      ['history', 'Chronologies', 'Timelines', 'scroll', 'Mathématiciens et découvertes sur une frise.', 'Mathematicians and discoveries on a timeline.'],
    ] },
  { id: 'teach', label: ['Enseigner', 'Teach'], icon: 'presentation-chart', hub: true,
    intro: ['Tout pour préparer, faire et prolonger une séance : un seul endroit pour les professeurs.', 'Everything to prepare, run and extend a lesson: one place for teachers.'],
    tabs: [
      ['teacher', 'En classe', 'In class', 'presentation-chart', 'Le tableau de bord : lancer la séance, projeter, reprendre ses récents.', 'The dashboard: launch the lesson, project, pick up recent items.'],
      ['quick', 'Séance rapide', 'Quick lesson', 'lightbulb', 'Une classe, un chapitre : la fiche professeur complète de la séance, prête à imprimer.', 'A class, a chapter: the complete teacher note of the lesson, ready to print.'],
      ['prepare', 'Préparer', 'Prepare', 'pencil-simple-line', 'Construire une séance avec ses phases et ses durées.', 'Build a lesson with its phases and timings.'],
      ['sheets', 'Fiches', 'Worksheets', 'pencil-simple-line', 'Fiches, quiz et évaluations, versions élève et professeur.', 'Worksheets, quizzes and tests, student and teacher versions.'],
      ['slides', 'Diaporamas', 'Slides', 'presentation-chart', 'Des diaporamas interactifs, prêts à projeter.', 'Interactive slides, ready to project.'],
      ['pack', 'Dossier sur mesure', 'Custom pack', 'books', 'Assembler ses propres documents à imprimer.', 'Assemble your own printable documents.'],
      ['sources', 'Sources LaTeX', 'LaTeX sources', 'scroll', 'Les sources de tous les PDF, à réutiliser.', 'The sources of every PDF, to reuse.'],
      ['relax', 'Détente', 'Relax', 'sparkle', 'Cinq pages du jour pour souffler.', 'Five pages of the day to unwind.'],
    ] },
];
export const HUB_IDS = SECTIONS.filter(s => s.hub).map(s => s.id);
// Pages reached from a tab count as that tab.
export const TAB_OF = { chapter: 'resources', library: 'resources', workshop: 'resources' };
// Tab id of a page (the past-papers view of the bank is its own tab).
export const tabOf = (page, id = '') => (page === 'bank' && id === 'annales' ? 'bank/annales' : TAB_OF[page] || page);
export const sectionOfTab = tab => SECTIONS.find(s => s.tabs.some(([id]) => id === tab)) || null;
// Section a route belongs to: a hub is its own section; any other page is found through its tab; else null.
export const sectionOfPage = (page, id = '') => SECTIONS.find(s => s.hub && s.id === page) || sectionOfTab(tabOf(page, id));
export const isHubPage = page => HUB_IDS.includes(page);
