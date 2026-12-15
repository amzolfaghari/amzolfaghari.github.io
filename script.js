(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const navToggle = document.getElementById("nav-toggle");
  const siteNav = document.getElementById("site-nav");

  if (navToggle && siteNav) {
    const closeMenu = () => {
      siteNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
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
  }

  /* ------------------------------------------------------------------------
     2. Interactive Work & Builds Category Filtering
     ------------------------------------------------------------------------ */
  const filterPills = Array.from(document.querySelectorAll(".filter-pill"));
  const workCards = Array.from(document.querySelectorAll(".work-card"));
  const filterCount = document.getElementById("filter-count");
  const emptyState = document.getElementById("work-empty");
  const resetFilterBtn = document.getElementById("reset-filter-btn");

  const applyFilter = (category) => {
    let visibleCount = 0;

    workCards.forEach((card) => {
      const cardCategories = (card.dataset.categories || "").split(/\s+/).filter(Boolean);
      const isMatch = category === "all" || cardCategories.includes(category);
      card.hidden = !isMatch;
      if (isMatch) visibleCount += 1;
    });

    filterPills.forEach((pill) => {
      const isActive = pill.dataset.filter === category;
      pill.classList.toggle("is-active", isActive);
      pill.setAttribute("aria-pressed", String(isActive));
    });

    if (filterCount) {
      const label = visibleCount === 1 ? "item" : "items";
      filterCount.textContent = `Showing ${visibleCount} of ${workCards.length} ${label}`;
    }

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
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
     3. Copy-to-Clipboard with Inline & Live Toast Feedback
     ------------------------------------------------------------------------ */
  const copyButtons = document.querySelectorAll("[data-copy]");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toast-message");
  let toastTimeout = null;

  const showToast = (message) => {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = message;
    toast.hidden = false;

    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toast.hidden = true;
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
        labelEl.textContent = "Copied!";

        showToast(`${labelName} copied: ${textToCopy}`);

        window.clearTimeout(resetLabelTimer);
        resetLabelTimer = window.setTimeout(() => {
          labelEl.textContent = originalText;
        }, 1800);
      } catch {
        showToast("Could not access clipboard. Please copy manually.");
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Scroll-Spy Active Navigation State & Current Year
     ------------------------------------------------------------------------ */
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-link[href^='#']");

  if ("IntersectionObserver" in window && sections.length && navLinks.length) {
    const observer = new IntersectionObserver(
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

    sections.forEach((section) => observer.observe(section));
  }

  /* ------------------------------------------------------------------------
     5. Reliable Scroll-to-Top for #top Links
     ------------------------------------------------------------------------ */
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
