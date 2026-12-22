import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './SectionScrollEffects.css';

const DIRECTIONS = ['left', 'right', 'top', 'bottom'];
const EXISTING_REVEALS = '.rv, .rise, .reveal-once, .xbl-reveal, .xcs-reveal, .xct-reveal, .exsp-rv, .exsd-rv';

export default function SectionScrollEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.getElementById('root');
    if (
      !root ||
      !window.IntersectionObserver ||
      !window.MutationObserver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return undefined;

    const targets = new Set();
    const settleTimers = new Map();
    let scanFrame = 0;
    let parallaxFrame = 0;

    const clearTarget = (target) => {
      observer.unobserve(target);
      targets.delete(target);
      const timer = settleTimers.get(target);
      if (timer) window.clearTimeout(timer);
      settleTimers.delete(target);
      target.classList.remove('section-scroll-target', 'section-scroll-visible', 'section-scroll-settled');
      target.removeAttribute('data-section-scroll-direction');
      target.removeAttribute('data-section-scroll-fade');
      target.removeAttribute('data-section-parallax-strength');
      target.style.removeProperty('--section-scroll-delay');
      target.style.removeProperty('--section-parallax-x');
      target.style.removeProperty('--section-parallax-y');
    };

    const scheduleParallax = () => {
      if (parallaxFrame) return;
      parallaxFrame = window.requestAnimationFrame(() => {
        parallaxFrame = 0;
        targets.forEach((target) => {
          if (!target.classList.contains('section-scroll-settled')) return;
          const bounds = target.getBoundingClientRect();
          if (bounds.bottom < -window.innerHeight || bounds.top > window.innerHeight * 2) return;

          const distance = Math.max(-1, Math.min(1, (window.innerHeight / 2 - (bounds.top + bounds.height / 2)) / (window.innerHeight / 2)));
          const strength = Number(target.dataset.sectionParallaxStrength) || 10;
          const direction = target.dataset.sectionScrollDirection;
          const horizontal = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
          target.style.setProperty('--section-parallax-x', `${distance * strength * horizontal * 0.3}px`);
          target.style.setProperty('--section-parallax-y', `${distance * strength}px`);
        });
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        target.classList.add('section-scroll-visible');
        observer.unobserve(target);
        const timer = window.setTimeout(() => {
          target.classList.add('section-scroll-settled');
          settleTimers.delete(target);
          scheduleParallax();
        }, 1100);
        settleTimers.set(target, timer);
      });
    }, { threshold: 0, rootMargin: '0px 0px -48px 0px' });

    const observeSections = () => {
      const sections = Array.from(root.querySelectorAll('section'));
      sections.forEach((section, sectionIndex) => {
        section.classList.add('section-scroll-container');
        const children = Array.from(section.children).filter((child) =>
          child.tagName !== 'SVG' &&
          child.tagName !== 'SECTION' &&
          !child.matches('script, style, template, [aria-hidden="true"], input, button, select, textarea')
        );
        const sectionTargets = children.length ? children : [section];

        sectionTargets.forEach((target, childIndex) => {
          targets.add(target);
          target.classList.add('section-scroll-target');
          target.dataset.sectionScrollDirection = DIRECTIONS[(sectionIndex + childIndex) % DIRECTIONS.length];
          target.dataset.sectionParallaxStrength = String(8 + ((sectionIndex + childIndex) % 3) * 4);
          target.style.setProperty('--section-scroll-delay', `${(childIndex % 4) * 90}ms`);
          if (target.matches(EXISTING_REVEALS)) target.removeAttribute('data-section-scroll-fade');
          else target.dataset.sectionScrollFade = 'true';
          if (!target.classList.contains('section-scroll-visible')) observer.observe(target);
        });
      });

      targets.forEach((target) => {
        if (!root.contains(target)) clearTarget(target);
      });
      scheduleParallax();
    };

    observeSections();
    const mutations = new MutationObserver(() => {
      if (scanFrame) return;
      scanFrame = window.requestAnimationFrame(() => {
        scanFrame = 0;
        observeSections();
      });
    });
    mutations.observe(root, { childList: true, subtree: true });
    window.addEventListener('scroll', scheduleParallax, { passive: true });
    window.addEventListener('resize', scheduleParallax);

    return () => {
      mutations.disconnect();
      observer.disconnect();
      window.removeEventListener('scroll', scheduleParallax);
      window.removeEventListener('resize', scheduleParallax);
      window.cancelAnimationFrame(scanFrame);
      window.cancelAnimationFrame(parallaxFrame);
      settleTimers.forEach((timer) => window.clearTimeout(timer));
      targets.forEach((target) => clearTarget(target));
      root.querySelectorAll('.section-scroll-container').forEach((section) => section.classList.remove('section-scroll-container'));
    };
  }, [pathname]);

  return null;
}
