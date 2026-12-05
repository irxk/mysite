/* Smooth wheel scrolling: the wheel sets a target, and a lerp eases the window toward it each frame.
   Desktop with a fine pointer only. Disabled for reduced motion and for scrollable code blocks. */
(() => {
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!finePointer || reduceMotion) return;

  const EASE = 0.12;
  let target = window.scrollY;
  let current = window.scrollY;
  let running = false;

  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  function step() {
    current += (target - current) * EASE;
    if (Math.abs(target - current) < 0.5) current = target;
    window.scrollTo({ top: current, behavior: "instant" });
    if (current !== target) {
      requestAnimationFrame(step);
    } else {
      running = false;
    }
  }

  window.addEventListener("wheel", (event) => {
    if (event.ctrlKey || event.defaultPrevented || event.deltaMode !== 0) return;
    if (event.target.closest?.("pre, .code-note")) return;
    event.preventDefault();
    target = Math.max(0, Math.min(maxScroll(), target + event.deltaY));
    if (!running) {
      running = true;
      requestAnimationFrame(step);
    }
  }, { passive: false });

  // Keep the target in sync when scrolling happens by other means (keys, scrollbar, anchors).
  window.addEventListener("scroll", () => {
    if (!running) {
      target = window.scrollY;
      current = window.scrollY;
    }
  }, { passive: true });
})();
