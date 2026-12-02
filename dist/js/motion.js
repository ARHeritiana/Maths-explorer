// Interface motion, design v9 "Seyès" (docs/DESIGN_V9.md): nothing moves on its own. A correction mark answers an event
// only, drawn in one stroke in the corner of the feedback box, like a teacher's pen: a tick for a right answer (green),
// a question mark for a wrong one (raspberry). The feedback box keeps the words; reduced motion shows no mark.
export function installInterfaceMotion() {}

const NS = "http://www.w3.org/2000/svg";
const MARKS = {
  tick: "M10 30 L24 44 L48 12",
  query: "M18 18 C18 6 44 6 44 20 C44 30 30 30 30 40 M30 50 L30 51",
};
function mark(element, kind, colour) {
  if (getComputedStyle(element).position === "static") element.style.position = "relative";
  element.querySelectorAll(":scope > .burst").forEach(old => old.remove());
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "burst");
  svg.setAttribute("viewBox", "0 0 56 56");
  svg.setAttribute("aria-hidden", "true");
  Object.assign(svg.style, { right: "8px", top: "-18px" });
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", MARKS[kind]);
  path.style.stroke = colour;
  svg.append(path);
  element.append(svg);
  setTimeout(() => svg.remove(), 1500);
}
export function celebrate(element, reduced) {
  if (!element || reduced?.()) return;
  mark(element, "tick", "var(--pos)");
}
export function illuminateFeedback(element, reduced) {
  if (!element || reduced() || !element.animate) return;
  if (element.classList.contains("success")) celebrate(element, reduced);
  else if (element.classList.contains("error")) mark(element, "query", "var(--neg)");
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
}
