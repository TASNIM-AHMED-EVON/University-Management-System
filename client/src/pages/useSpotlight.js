import { useEffect } from "react";

// Cards and buttons that get the cursor-following spotlight (see styles.css, section 13).
const SELECTOR =
  ".feature-card, .stat-card, .snapshot-item, .surface-card, .assistant-info-card, .assistant-trust-card, .suggestion-grid button";

/**
 * Tracks the pointer over spotlight cards and writes its position into --mx / --my on the
 * card, so the CSS can draw a soft light that follows the cursor. Does nothing on touch screens.
 */
export default function useSpotlight() {
  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) return undefined;
    let frame = 0;
    function onMove(event) {
      const card = event.target instanceof Element ? event.target.closest(SELECTOR) : null;
      if (!card) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - box.left}px`);
        card.style.setProperty("--my", `${event.clientY - box.top}px`);
      });
    }
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}
