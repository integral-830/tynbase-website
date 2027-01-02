// Shared by both bundles. Movement is a bonus: nothing on the site depends on it.
import { animate } from "motion/mini";
import { spring as physics } from "motion";
// Chrome may prepare a page before it is opened. Nothing starts to move until it is shown.
if (document.prerendering) await new Promise((go) => document.addEventListener("prerenderingchange", go, { once: true }));
export const $ = (id) => document.getElementById(id);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export function element(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// How far the page has moved past the homepage picture, from 0 to 1.
export const flow = { p: 0 };
// Framer Motion's small engine: springs that the browser runs off the main thread.
export const spring = (els, { opacity, x, y, scale }, { gap = 0, wait = 0, stiffness = 420, damping = 34 } = {}) => {
  if (calm) return;
  const n = (v, i, d) => (v ? v[i] : d), move = x || y || scale, at = (i) => `translate(${n(x, i, 0)}px,${n(y, i, 0)}px) scale(${n(scale, i, 1)})`;
  [].concat(els instanceof Element ? els : [...els]).forEach((el, i) => {
    const run = animate(el, { ...(opacity && { opacity }), ...(move && { transform: [at(0), at(1)] }) }, { type: physics, stiffness, damping, delay: wait + i * gap });
    run.finished?.then(() => { el.style.transform = ""; el.style.opacity = ""; }, () => {});
  });
};
