/* Page transition fallback (Firefox and other browsers without cross-document View Transitions).
   The iris is driven by the Web Animations API, so it does not depend on CSS class timing.
   A flag in sessionStorage tells the next page to start covered and open the iris. */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'rua-iris';
  const DURATION = 650;
  const EASE = 'cubic-bezier(.7, 0, .3, 1)';
  const HIDDEN = 'translate(-50%, -50%) scale(0)';
  const COVERED = 'translate(-50%, -50%) scale(1)';

  const flag = {
    get() { try { return sessionStorage.getItem(KEY); } catch (error) { return null; } },
    set() { try { sessionStorage.setItem(KEY, '1'); } catch (error) { /* storage unavailable */ } },
    clear() { try { sessionStorage.removeItem(KEY); } catch (error) { /* storage unavailable */ } },
  };

  // Chromium-based browsers use native View Transitions (pages.css); reduced motion skips motion.
  if ('startViewTransition' in document || reduceMotion) {
    root.classList.remove('iris-pending');
    flag.clear();
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'page-iris';
  overlay.setAttribute('aria-hidden', 'true');
  document.body.append(overlay);

  const openIris = () => overlay.animate(
    [{ transform: COVERED }, { transform: HIDDEN }],
    { duration: DURATION, easing: EASE, fill: 'forwards' },
  );
  const closeIris = () => overlay.animate(
    [{ transform: HIDDEN }, { transform: COVERED }],
    { duration: DURATION, easing: EASE, fill: 'forwards' },
  );

  // Arriving: the page was covered by the inline snippet. Start covered, then open.
  if (flag.get()) {
    flag.clear();
    openIris();
  }
  root.classList.remove('iris-pending');

  // Back/forward from the back-forward cache: reset the overlay and open it again.
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    flag.clear();
    overlay.getAnimations().forEach((animation) => animation.cancel());
    openIris();
  });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;

    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    // Same-page anchors keep the normal scroll behaviour.
    if (url.pathname === window.location.pathname && url.hash) return;
    if (url.href === window.location.href) return;

    event.preventDefault();
    flag.set();
    closeIris().finished.then(() => { window.location.href = url.href; }).catch(() => {});
  });
})();