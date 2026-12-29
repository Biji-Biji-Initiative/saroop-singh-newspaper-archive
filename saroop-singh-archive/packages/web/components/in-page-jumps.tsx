"use client";

import { useEffect } from "react";

/**
 * Three things for plain "#" links, such as the years of his life and the places on the map.
 *
 * Next.js ignores a history entry it did not make, so Back would change the address and leave the
 * wrong page on the screen. The new entry is given the state of the one before it: same page.
 *
 * Chrome's first Back to such an entry goes to the heading that was jumped to, not to where the
 * reader had scrolled on to. The spot is noted on the way out and put back when that happens.
 *
 * And a jump is seen as a run down the lane, while Back returns at once.
 */
export function InPageJumps() {
  useEffect(() => {
    const page = document.documentElement;
    const spots = new Map<string, number>();
    let before: unknown = null;
    let landed = 0;

    const keep = () => {
      if (before && window.history.state === null) window.history.replaceState(before, "");
    };
    const pressed = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (!link.getAttribute("href")?.startsWith("#")) {
        spots.set(window.location.href, window.scrollY);
        return;
      }
      before = window.history.state || before;
      page.classList.add("jumping");
      window.clearTimeout(landed);
      landed = window.setTimeout(() => page.classList.remove("jumping"), 1500);
      // Pressing the same link twice makes no "hashchange".
      window.setTimeout(keep, 50);
    };
    const returned = (event: PopStateEvent) => {
      const { hash, href } = window.location;
      const spot = spots.get(href);
      // Pressing a "#" link is also a "popstate", without a state.
      if (!event.state || !hash || spot === undefined) return;
      let frames = 0;
      const check = () => {
        const heading = document.getElementById(hash.slice(1));
        if (!heading) {
          if (frames++ < 30) window.requestAnimationFrame(check);
          return;
        }
        const margin = parseFloat(getComputedStyle(heading).scrollMarginTop) || 0;
        if (Math.abs(heading.getBoundingClientRect().top - margin) < 4) window.scrollTo(0, spot);
      };
      window.requestAnimationFrame(check);
    };

    // Before React's own listeners, which open the next page.
    document.addEventListener("click", pressed, true);
    window.addEventListener("hashchange", keep);
    window.addEventListener("popstate", returned);
    return () => {
      document.removeEventListener("click", pressed, true);
      window.removeEventListener("hashchange", keep);
      window.removeEventListener("popstate", returned);
      window.clearTimeout(landed);
    };
  }, []);
  return null;
}
