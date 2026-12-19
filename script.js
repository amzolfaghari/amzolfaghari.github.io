(() => {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ------------------------------------------------------------------------
     1. Reading Progress Rail (60fps rAF-throttled scaleX)
     ------------------------------------------------------------------------ */
  const scrollProgressBar = document.getElementById("scroll-progress-bar");

  if (scrollProgressBar) {
    let isTicking = false;

    const updateScrollProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      scrollProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      isTicking = false;
    };

    const requestProgressUpdate = () => {
      if (!isTicking) {
        isTicking = true;
        window.requestAnimationFrame(updateScrollProgress);
      }
    };

    window.addEventListener("scroll", requestProgressUpdate, { passive: true });
    window.addEventListener("resize", requestProgressUpdate, { passive: true });
    updateScrollProgress();
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer (Animated Reveal & Icon Toggle)
     ------------------------------------------------------------------------ */
  const navToggle = document.getElementById("nav-toggle");
  const navToggleIcon = navToggle ? navToggle.querySelector(".nav-toggle-icon") : null;
  const siteNav = document.getElementById("site-nav");
  const siteHeader = document.querySelector(".site-header");

  if (navToggle && siteNav) {
    const setMenuState = (isOpen) => {
      siteNav.classList.toggle("is-open", isOpen);
      navToggle.setAttribute("aria-expanded", String(isOpen));
      if (navToggleIcon) {
        navToggleIcon.textContent = isOpen ? "✕" : "≡";
      }
    };

    const closeMenu = () => setMenuState(false);

    navToggle.addEventListener("click", () => {
      const nextState = !siteNav.classList.contains("is-open");
      setMenuState(nextState);
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
        closeMenu();
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        siteNav.classList.contains("is-open") &&
        siteHeader &&
        !siteHeader.contains(event.target)
      ) {
        closeMenu();
      }
    });

    const desktopMedia = window.matchMedia("(min-width: 769px)");
    const handleDesktopChange = (event) => {
      if (event.matches && siteNav.classList.contains("is-open")) {
        closeMenu();
      }
    };

    if (typeof desktopMedia.addEventListener === "function") {
      desktopMedia.addEventListener("change", handleDesktopChange);
    }
  }

  /* ------------------------------------------------------------------------
     3. Scroll-Triggered Reveal System (Trigger Once & Settle Cleanly)
     ------------------------------------------------------------------------ */
  const revealElements = Array.from(document.querySelectorAll(".reveal"));

  const settleAllReveals = () => {
    revealElements.forEach((el) => {
      el.classList.add("is-visible", "is-settled");
      el.style.removeProperty("--reveal-delay");
    });
  };

  if (revealElements.length > 0) {
    if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
      settleAllReveals();
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          const intersecting = entries
            .filter((entry) => entry.isIntersecting)
            .map((entry) => entry.target);

          intersecting.forEach((el, batchIndex) => {
            observer.unobserve(el);

            const delayMs = Math.min(batchIndex * 70, 350);
            if (delayMs > 0) {
              el.style.setProperty("--reveal-delay", `${delayMs}ms`);
            }

            el.classList.add("is-visible");

            window.setTimeout(() => {
              el.classList.add("is-settled");
              el.style.removeProperty("--reveal-delay");
            }, 420 + delayMs);
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
      );

      revealElements.forEach((el) => revealObserver.observe(el));

      if (typeof prefersReducedMotion.addEventListener === "function") {
        prefersReducedMotion.addEventListener("change", (event) => {
          if (event.matches) {
            revealObserver.disconnect();
            settleAllReveals();
          }
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     4. Interactive Work & Builds Category Filtering
     ------------------------------------------------------------------------ */
  const filterPills = Array.from(document.querySelectorAll(".filter-pill"));
  const workGrid = document.getElementById("work-grid");
  const workCards = Array.from(document.querySelectorAll(".work-card"));
  const filterCount = document.getElementById("filter-count");
  const emptyState = document.getElementById("work-empty");
  const resetFilterBtn = document.getElementById("reset-filter-btn");
  let activeCategory = "all";
  let filterCountTimer = null;

  const triggerStampAnimation = (element, delayMs = 0) => {
    element.classList.remove("is-filtering");
    if (delayMs > 0) {
      element.style.animationDelay = `${delayMs}ms`;
    } else {
      element.style.removeProperty("animation-delay");
    }

    element.addEventListener(
      "animationend",
      () => {
        element.classList.remove("is-filtering");
        element.style.removeProperty("animation-delay");
      },
      { once: true }
    );
  };

  const applyFilter = (category) => {
    const isCategoryChange = category !== activeCategory;
    activeCategory = category;

    const matchedCards = [];

    workCards.forEach((card) => {
      const cardCategories = (card.dataset.categories || "").split(/\s+/).filter(Boolean);
      const isMatch = category === "all" || cardCategories.includes(category);
      card.classList.remove("is-filtering");
      card.hidden = !isMatch;
      if (isMatch) {
        card.classList.add("is-visible", "is-settled");
        matchedCards.push(card);
      }
    });

    const visibleCount = matchedCards.length;

    filterPills.forEach((pill) => {
      const isActive = pill.dataset.filter === category;
      pill.classList.toggle("is-active", isActive);
      pill.setAttribute("aria-pressed", String(isActive));
    });

    if (emptyState) {
      emptyState.classList.remove("is-filtering");
      emptyState.hidden = visibleCount > 0;
    }

    if (isCategoryChange && !prefersReducedMotion.matches) {
      if (matchedCards.length > 0 && workGrid) {
        void workGrid.offsetWidth;
        matchedCards.forEach((card, index) => {
          triggerStampAnimation(card, index * 45);
          card.classList.add("is-filtering");
        });
      } else if (visibleCount === 0 && emptyState) {
        void emptyState.offsetWidth;
        triggerStampAnimation(emptyState, 0);
        emptyState.classList.add("is-filtering");
      }
    }

    if (filterCount) {
      const label = visibleCount === 1 ? "item" : "items";
      filterCount.textContent = `Showing ${visibleCount} of ${workCards.length} ${label}`;

      if (isCategoryChange) {
        filterCount.classList.add("is-updated");
        window.clearTimeout(filterCountTimer);
        filterCountTimer = window.setTimeout(() => {
          filterCount.classList.remove("is-updated");
        }, 420);
      }
    }
  };

  if (filterPills.length > 0 && workCards.length > 0) {
    filterPills.forEach((pill, index) => {
      pill.addEventListener("click", () => {
        applyFilter(pill.dataset.filter || "all");
      });

      // Arrow-key navigation across filter pills
      pill.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const nextIndex = (index + direction + filterPills.length) % filterPills.length;
          filterPills[nextIndex].focus();
        }
      });
    });

    if (resetFilterBtn) {
      resetFilterBtn.addEventListener("click", () => {
        applyFilter("all");
        filterPills[0].focus();
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Copy-to-Clipboard with Tactile Button State & Countdown Toast
     ------------------------------------------------------------------------ */
  const copyButtons = document.querySelectorAll("[data-copy]");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toast-message");
  let toastDismissTimer = null;
  let toastHideTimer = null;

  const showToast = (message) => {
    if (!toast || !toastMessage) return;

    window.clearTimeout(toastDismissTimer);
    window.clearTimeout(toastHideTimer);

    toastMessage.textContent = message;
    toast.classList.remove("is-counting");
    toast.hidden = false;

    // Force layout flush so slide-up transition & 2600ms countdown restart cleanly
    void toast.offsetWidth;
    toast.classList.add("is-visible", "is-counting");

    toastDismissTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
      const exitDuration = prefersReducedMotion.matches ? 0 : 230;

      toastHideTimer = window.setTimeout(() => {
        toast.hidden = true;
        toast.classList.remove("is-counting");
      }, exitDuration);
    }, 2600);
  };

  const copyText = async (value) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }

    // Fallback for local file:// previews or older browsers
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  };

  copyButtons.forEach((button) => {
    let resetLabelTimer = null;

    button.addEventListener("click", async () => {
      const textToCopy = button.dataset.copy;
      const labelName = button.dataset.copyLabel || "Text";
      if (!textToCopy) return;

      try {
        await copyText(textToCopy);
        const labelEl = button.querySelector(".btn-label") || button;
        const originalText = labelEl.dataset.originalText || labelEl.textContent;
        labelEl.dataset.originalText = originalText;

        const isMini = button.classList.contains("mini-copy-btn");
        labelEl.textContent = isMini ? "✓ Copied" : "✓ Copied!";
        button.classList.add("is-copied");

        showToast(`${labelName} copied: ${textToCopy}`);

        window.clearTimeout(resetLabelTimer);
        resetLabelTimer = window.setTimeout(() => {
          labelEl.textContent = originalText;
          button.classList.remove("is-copied");
        }, 1800);
      } catch {
        showToast("Could not access clipboard. Please copy manually.");
      }
    });
  });

  /* ------------------------------------------------------------------------
     6. Scroll-Spy Active Navigation State & Current Year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-link[href^='#']");

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            if (link.getAttribute("href") === activeId) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );

    sections.forEach((section) => spyObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     7. Reliable Scroll-to-Top for #top Links
     ------------------------------------------------------------------------ */
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth",
      });

      navLinks.forEach((navLink) => navLink.removeAttribute("aria-current"));

      if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    });
  });
})();
