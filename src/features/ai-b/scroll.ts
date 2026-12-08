import type { MouseEvent } from "react";

/**
 * Click handler for a link to a part of this page: scrolls there, as page A
 * does. A visitor who asked for less motion gets a jump, not a glide.
 */
export const scrollToId = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
};
