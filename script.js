/* Sena. Small, dependency-free page behaviour. */
(() => {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");

  const LANG = root.lang && root.lang.toLowerCase().startsWith("ja") ? "ja" : "en";
  const STRINGS = {
    ja: {
      copied: "Discord ID をコピーしました",
      copyFail: "コピーできませんでした",
      noClipboard: "クリップボードを利用できません",
      menuOpen: "メニューを開く",
      menuClose: "メニューを閉じる",
    },
    en: {
      copied: "Discord ID copied",
      copyFail: "Could not copy",
      noClipboard: "Clipboard unavailable",
      menuOpen: "Open menu",
      menuClose: "Close menu",
    },
  };
  const strings = STRINGS[LANG];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Remember the language choice for the root redirect. */
  document.querySelectorAll("[data-lang-link]").forEach((link) => {
    link.addEventListener("click", () => {
      try {
        localStorage.setItem("rua-lang", link.getAttribute("data-lang-link"));
      } catch (error) {
        /* storage unavailable */
      }
    });
  });

  /* Header state. */
  const header = document.querySelector(".site-header");
  let scrollQueued = false;

  const updateScroll = () => {
    scrollQueued = false;
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  const queueScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScroll);
  };

  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll, { passive: true });
  updateScroll();

  /* Mobile navigation. */
  const menuToggle = document.querySelector(".menu-toggle");
  const siteNav = document.querySelector("#site-nav");

  if (menuToggle && siteNav) {
    const setMenu = (open, restoreFocus = false) => {
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? strings.menuClose : strings.menuOpen);
      siteNav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);

      if (open) {
        const firstLink = siteNav.querySelector("a");
        window.setTimeout(() => {
          if (siteNav.classList.contains("is-open")) {
            firstLink?.focus({ preventScroll: true });
          }
        }, 60);
      } else if (restoreFocus) {
        menuToggle.focus({ preventScroll: true });
      }
    };

    menuToggle.addEventListener("click", () => {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("click", (event) => {
      if (!siteNav.classList.contains("is-open")) return;
      if (!event.target.closest(".site-header")) setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (!siteNav.classList.contains("is-open")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(false, true);
        return;
      }

      if (event.key !== "Tab") return;
      const isVisible = (element) => element.getClientRects().length > 0;
      const focusables = [
        ...siteNav.querySelectorAll("a[href]"),
        ...document.querySelectorAll(".lang-switch a"),
        menuToggle,
      ].filter(isVisible);
      if (!focusables.length) return;
      const current = focusables.indexOf(document.activeElement);
      event.preventDefault();
      if (current === -1) {
        focusables[0].focus();
        return;
      }
      const next = (current + (event.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
      focusables[next].focus();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1000 && siteNav.classList.contains("is-open")) {
        setMenu(false);
      }
    });
  }

  /* Reveal on scroll. */
  const revealTargets = document.querySelectorAll("[data-reveal]");
  if (revealTargets.length) {
    if (!reduceMotion && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const tallerThanViewport = entry.boundingClientRect.height > window.innerHeight;
            if (!tallerThanViewport && entry.intersectionRatio < 0.1) continue;
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        },
        { threshold: [0, 0.1], rootMargin: "0px 0px -4% 0px" }
      );
      revealTargets.forEach((element) => observer.observe(element));
    } else {
      revealTargets.forEach((element) => element.classList.add("is-revealed"));
    }
  }

  /* Year + Japan time. */
  const yearNodes = document.querySelectorAll("[data-year]");
  const timeNodes = document.querySelectorAll("[data-time]");
  const timeFormatter = new Intl.DateTimeFormat(LANG === "ja" ? "ja-JP" : "en-GB", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const updateClock = () => {
    const now = new Date();
    const time = timeFormatter.format(now);
    yearNodes.forEach((node) => {
      node.textContent = String(now.getFullYear());
    });
    timeNodes.forEach((node) => {
      node.textContent = time;
    });
  };

  updateClock();
  window.setInterval(updateClock, 30_000);

  /* Copy the Discord user ID. */
  const copyButton = document.querySelector(".copy-button");
  const copyFeedback = document.querySelector(".copy-feedback");
  let feedbackTimer;

  const copyText = async (text) => {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (error) {
        /* Fall back to the selection API below. */
      }
    }
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    if (!ok) throw new Error("copy failed");
  };

  copyButton?.addEventListener("click", async () => {
    const id = copyButton.getAttribute("data-copy-id");
    let message = strings.copied;

    if (!id) {
      message = strings.copyFail;
    } else {
      try {
        await copyText(id);
      } catch (error) {
        message = navigator.clipboard ? strings.copyFail : strings.noClipboard;
      }
    }

    if (copyFeedback) {
      copyFeedback.textContent = message;
      copyFeedback.classList.add("is-visible");
      window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => copyFeedback.classList.remove("is-visible"), 2600);
    }
  });

  /* Stack filter. */
  const filterBar = document.querySelector("[data-filter-bar]");
  if (filterBar) {
    const chips = [...filterBar.querySelectorAll("[data-filter]")];
    const cards = [...document.querySelectorAll("[data-tool]")];
    const count = filterBar.querySelector("[data-filter-count]");
    const total = cards.length;

    const applyFilter = (category) => {
      let shown = 0;
      cards.forEach((card) => {
        const matches = category === "all" || card.dataset.tool === category;
        card.hidden = !matches;
        if (matches) shown += 1;
      });
      chips.forEach((chip) => {
        chip.setAttribute("aria-pressed", String(chip.dataset.filter === category));
      });
      if (count) {
        count.textContent = `${String(shown).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
      }
    };

    chips.forEach((chip) => {
      chip.addEventListener("click", () => applyFilter(chip.dataset.filter || "all"));
    });
  }

})();
