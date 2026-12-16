import { useEffect } from "react";
import { installAwardMotion } from "./HomepageMotion";

// Animate only after observation; unobserved content is always visible.
export function useSiteMotion() {
  useEffect(() => {
    const root = document.querySelector(".ex");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const removeAwardMotion = installAwardMotion(root);
    if (!window.IntersectionObserver) return removeAwardMotion;
    let observer: IntersectionObserver | undefined;
    try {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add(entry.target.classList.contains("system-sequence") ? "system-active" : "reveal-once");
          observer?.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      root.querySelectorAll("section > div[style*='max-width'], section > .ind-wrap, footer > div").forEach((container) => {
        Array.from(container.children).filter((child) => child.tagName !== "SVG").forEach((child, i) => {
          if (container.closest("#top, .industry-hero")) return;
          (child as HTMLElement).style.setProperty("--reveal-delay", `${Math.min(i, 3) * 70}ms`);
          observer?.observe(child);
        });
      });
      root.querySelectorAll(".row, [data-card], .system-sequence").forEach((element, i) => {
        (element as HTMLElement).style.setProperty("--reveal-delay", `${(i % 3) * 70}ms`);
        observer?.observe(element);
      });
      root.querySelectorAll(".also-build-row").forEach((element, i) => {
        (element as HTMLElement).style.setProperty("--reveal-delay", `${i * 70}ms`);
        observer?.observe(element);
      });
    } catch {
      observer?.disconnect();
    }
    return () => { observer?.disconnect(); removeAwardMotion(); };
  }, []);
}