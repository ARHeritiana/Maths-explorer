# Design v9: "Seyès" (2 December 2026)

Asked by the owner on 2 December 2026 after a phone screenshot of a chapter page in v8 ("This is horrendous. Use some
design skills and rework the UI"), with the choice "new site-wide look". It replaces the visual rules of v8 "Bande
dessinée" (`docs/DESIGN_V8.md`, kept: its ergonomic rules, their sources and the section structure still hold). No page,
address or content was removed.

## Idea

The site is a French school notebook. Every page is a sheet of Seyès paper: its title is written on the blue ruling,
beside the red margin that runs down the sheet. That sheet is the one memorable element; everything else is quiet.

Why it replaced the comic look: on a phone, Impact capitals with a red shadow, 3 px outlines and solid offset shadows on
every box, and chapter tabs that wrapped into a heap of yellow boxes left no hierarchy; every element shouted equally.

## Visual rules

| | |
|---|---|
| Palette, Jour | paper `#f4f6fa`, sheet `#ffffff`, ink `#16213e` (blue-black), secondary ink `#2d3954`, muted `#515c75`, rules `#d6dcea`, control outline `#8792ad`. |
| Palette, Nuit | paper `#0f1626`, sheet `#172033`, ink `#e9edf6`, rules `#2b3854`. |
| Meaning | `--margin` red = the margin and the current place (current tab, current section); `--shape` / `--accent` red = the studied object (figures, numbering, warnings); `--obj2` blue = the second object, a suggestion, focus; `--pos` / `--neg` always with a word. The main action is filled in ink, never red. |
| Type | Interface and text: Atkinson Hyperlegible Next (SIL OFL, self-hosted in `site/fonts/`, drawn for legibility), 17 px. Titles and mathematics: STIX Two Text. Sentence case everywhere; no capitals labels, no letter-spaced kickers. |
| Shape | 1 px rules, no solid shadows. Corners: 6 px for controls, 10 px for panels, 4 px for the sheet. Notes and examples are a 4 px coloured left rule (blue: example or suggestion; red: point to watch). |
| Sheet | `#app > .page`: white sheet, blue Seyès ruling (thin every 8 px, stronger every 32 px) fading out under the title, red margin line down the whole sheet. Phone: full width, margin at 12 px. The home opening is written on the same ruling. |
| Mark | A rounded square of ink with the red margin, two faint rules and a white pi (`site/js/app.js` `brandMark`; the favicon is copied from it). |
| Motion | Only as feedback: `site/js/motion.js` draws a correction mark in one stroke (a green tick for a right answer, a raspberry question mark for a wrong one); the feedback box keeps the words; nothing under reduced motion. |

## Chapter page

- The sections of a chapter are one row of tabs (underline in margin red) that scrolls sideways on a phone, never wraps.
- "Présenter et manipuler" is an outlined button: right of the tabs when wide, above them on a phone.
- The two invitations of the Cours tab (check the prerequisites, handle a figure first) are one "where to start" note of
  one or two rows, each with a short line saying what it opens.

## Files

Tokens `site/styles/tokens.css`; the layer `site/styles/notebook.css`, loaded last by `site/index.html` and the standalone
timeline; the slide player's copy of the tokens and fonts in `site/slides/player.css` (exports use Google Fonts,
`scripts/export-slides.py`); foundation lessons through `site/resources/basics/basics-theme.css`; generated HTML resources
through `site/resources/document-theme.css`.

## Not yet converted

- PDFs and Beamer lectures (`content/tex/core/mx-brand.sty`, Anton and Comic Neue) and the share image
  (`scripts/share-image.py`) still carry v8; converting them needs a TeX rebuild of every PDF.
- Older rules in `site/styles/pages.css` still name thick outlines; `notebook.css` overrides them where they show.
- The Anton and Comic Neue font files stay in `site/fonts/` for the PDFs until they are converted.

## Rollback

Revert the pull request of 2 December 2026: it restores `site/styles/comic.css`, the v8 tokens and the starburst.
