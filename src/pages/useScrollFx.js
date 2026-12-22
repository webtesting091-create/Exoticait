import { useEffect } from 'react';
import { animate, inView, scroll } from 'framer-motion';

const OPEN = 'inset(0% 0% 0% 0% round 4px)';
const curtainUp = { opacity: [0, 1], clipPath: ['inset(100% 0% 0% 0% round 4px)', OPEN], scale: [0.94, 1] };
const wipe = { opacity: [0, 1], clipPath: ['inset(0% 100% 0% 0% round 4px)', OPEN] };
const focus = { opacity: [0, 1], scale: [0.92, 1], filter: ['blur(16px)', 'blur(0px)'] };
const flip = { opacity: [0, 1], transformPerspective: [900, 900], rotateX: [-70, 0] };
const pop = { opacity: [0, 1], scale: [0.6, 1] };

// [selector, animation, delay between neighbours in seconds]. The Work cards are handled in Hompage.jsx
const EFFECTS = [
  ['section:not(#top):not(#work) h2', wipe],
  ['#services .row', curtainUp, 0.18],
  ['#ai [role="tab"]', wipe, 0.12],
  ['#ai [data-card], .roi-calculator, .tm__inner', focus],
  ['.system-tool, .system-person', pop, 0.14],
  ['.system-ai, .system-record', wipe],
  ['.work-step, .trust__stat, .page-card', flip, 0.14],
  ['.about-point, button[aria-expanded]', wipe, 0.12],
  ['.trust__logo', pop, 0.08],
  ['#blog article', curtainUp, 0.16],
  ['.bcta__inner, #contact > div', focus],
];

export default function useScrollFx(data, posts) {
  useEffect(() => {
    const root = document.querySelector('.ex[data-document-role="page"]');
    if (!data || !root) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const seen = new WeakSet();
    const stops = [];

    const watch = () => {
      EFFECTS.forEach(([selector, frames, step = 0]) => {
        root.querySelectorAll(selector).forEach((el, i) => {
          if (seen.has(el)) return;
          seen.add(el);
          const stop = inView(el, () => {
            // CSS transitions would fight with the animation and cause stutter
            el.style.transition = 'none';
            el.style.opacity = '0';
            animate(el, frames, { duration: 0.9, delay: (i % 4) * step, ease: [0.16, 1, 0.3, 1] })
              .then(() => {
                el.style.transition = '';
                el.style.transform = '';
                el.style.filter = '';
                el.style.clipPath = '';
              });
            stop();
          }, { amount: 0.2 });
          stops.push(stop);
        });
      });
    };
    watch();

    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });

    // Parallax only on decorations, so text and layout stay steady
    root.querySelectorAll('#ai > svg, #contact > svg, .tm__mark').forEach((el) => {
      stops.push(scroll(animate(el, { y: [-60, 60] }, { ease: 'linear' }), {
        target: el.closest('section'),
        offset: ['start end', 'end start'],
      }));
    });

    return () => {
      mo.disconnect();
      stops.forEach((stop) => stop());
    };
  }, [data, posts]);
}