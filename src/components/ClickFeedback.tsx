"use client";

import { useEffect } from "react";

const INTERACTIVE_SELECTOR = [
  "button:not(:disabled)",
  '[role="button"]:not([aria-disabled="true"])',
  'input[type="submit"]:not(:disabled)',
  'input[type="button"]:not(:disabled)',
  'a[class*="Cta"]',
  'a[class*="Btn"]',
  'a[class*="watchLink"]',
].join(", ");

const PRESS_TIMERS = new WeakMap<HTMLElement, number>();

export default function ClickFeedback() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const spawnRipple = (x: number, y: number, isDarkSurface: boolean) => {
      const ripple = document.createElement("span");
      ripple.className = isDarkSurface
        ? "traxva-click-ripple traxva-click-ripple--light"
        : "traxva-click-ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      document.body.appendChild(ripple);

      ripple.addEventListener(
        "animationend",
        () => {
          ripple.remove();
        },
        { once: true }
      );

      // Fallback cleanup in case animationend doesn't fire
      window.setTimeout(() => {
        if (ripple.isConnected) ripple.remove();
      }, 600);
    };

    const triggerPress = (target: HTMLElement) => {
      if (target.classList.contains("cover")) return;

      const prevTimer = PRESS_TIMERS.get(target);
      if (prevTimer) {
        window.clearTimeout(prevTimer);
      }

      target.removeAttribute("data-pressed");
      // Force reflow so rapid consecutive clicks restart the press animation
      void target.offsetWidth;
      target.setAttribute("data-pressed", "true");

      const timer = window.setTimeout(() => {
        target.removeAttribute("data-pressed");
        PRESS_TIMERS.delete(target);
      }, 280);
      PRESS_TIMERS.set(target, timer);
    };

    const handleClick = (event: MouseEvent) => {
      if (prefersReducedMotion.matches) return;

      const rawTarget = event.target as HTMLElement | null;
      if (!rawTarget) return;

      const interactive = rawTarget.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!interactive) return;

      triggerPress(interactive);

      const rect = interactive.getBoundingClientRect();
      const x = event.clientX > 0 ? event.clientX : rect.left + rect.width / 2;
      const y = event.clientY > 0 ? event.clientY : rect.top + rect.height / 2;

      const bg = window.getComputedStyle(interactive).backgroundColor;
      const isDarkSurface = isColorDark(bg);

      spawnRipple(x, y, isDarkSurface);
    };

    document.addEventListener("click", handleClick, { capture: true, passive: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, []);

  return null;
}

function isColorDark(rgbString: string): boolean {
  const match = rgbString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return false;
  const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
  if (alpha < 0.25) return false;
  const r = parseInt(match[1], 10);
  const g = parseInt(match[2], 10);
  const b = parseInt(match[3], 10);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}
