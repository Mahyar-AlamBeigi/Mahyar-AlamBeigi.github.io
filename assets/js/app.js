(function () {
  "use strict";

  const DATA = window.RESUME_DATA;
  if (!DATA) return;

  const state = {
    lang: "en",
    theme: "dark",
    pipeline: "fraud",
    stageIndex: 0,
    projectFilter: "all",
    skillFilter: "all"
  };

  let toastTimer = null;

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function createExternalArrowSvg() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M7 17 17 7M7 7h10v10");
    svg.appendChild(path);
    return svg;
  }

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const qLang = params.get("lang");
    if (qLang === "fa" || qLang === "en") return qLang;
    try {
      const saved = localStorage.getItem("resume_lang");
      if (saved === "fa" || saved === "en") return saved;
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return "en";
  }

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem("resume_theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
    return "dark";
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", theme === "dark" ? "#0b0f17" : "#f8fafc");
    }
    try {
      localStorage.setItem("resume_theme", theme);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function applyStaticTranslations(lang) {
    const dict = DATA.ui[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
    document.title = dict.pageTitle;

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (dict[key] !== undefined) {
        node.textContent = dict[key];
      }
    });

    const langLabel = document.getElementById("lang-label");
    const langToggle = document.getElementById("lang-toggle");
    if (langLabel) langLabel.textContent = dict.langToggleLabel;
    if (langToggle) {
      langToggle.setAttribute("title", dict.langToggleTitle);
      langToggle.setAttribute("aria-label", dict.langToggleTitle);
    }
  }

  function renderPipeline() {
    const stagesHost = document.getElementById("pipeline-stages");
    const detailHost = document.getElementById("pipeline-detail");
    if (!stagesHost || !detailHost) return;

    const pipe = DATA.pipelines[state.pipeline];
    const lang = state.lang;
    const dict = DATA.ui[lang];

    if (state.stageIndex >= pipe.stages.length) {
      state.stageIndex = 0;
    }

    stagesHost.replaceChildren();
    pipe.stages.forEach((stage, idx) => {
      const btn = createEl("button", "stage-btn" + (idx === state.stageIndex ? " is-active" : ""));
      btn.type = "button";
      btn.addEventListener("click", () => {
        state.stageIndex = idx;
        renderPipeline();
      });

      const left = createEl("span", "stage-btn__left");
      left.appendChild(createEl("span", "stage-index", String(idx + 1).padStart(2, "0")));
      left.appendChild(createEl("span", "stage-title", stage.title[lang]));

      const tech = createEl("span", "stage-tech ltr-isolate", stage.tech);
      btn.append(left, tech);
      stagesHost.appendChild(btn);
    });

    const active = pipe.stages[state.stageIndex];
    detailHost.replaceChildren();
    detailHost.appendChild(createEl("p", "pipeline-detail__label", active.label[lang]));
    detailHost.appendChild(createEl("p", "pipeline-detail__text", active.desc[lang]));

    const footer = createEl("div", "pipeline-detail__footer");
    footer.appendChild(createEl("span", "pipeline-detail__tags ltr-isolate", active.tags));

    const link = createEl("a", "pipeline-detail__link", dict.archViewRepo);
    link.href = pipe.repoUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    footer.appendChild(link);

    detailHost.appendChild(footer);
  }

  function shouldSpanWide(item, visibleItems, isVisible) {
    return (
      isVisible &&
      visibleItems.length % 2 === 1 &&
      visibleItems[visibleItems.length - 1] === item
    );
  }

  function renderProjects() {
    const host = document.getElementById("projects-grid");
    if (!host) return;

    const lang = state.lang;
    const dict = DATA.ui[lang];
    host.replaceChildren();

    const visibleProjects = DATA.projects.filter(
      (proj) => state.projectFilter === "all" || proj.categories.includes(state.projectFilter)
    );

    DATA.projects.forEach((proj) => {
      const matchesFilter =
        state.projectFilter === "all" || proj.categories.includes(state.projectFilter);

      const card = createEl(
        "article",
        "project-card" +
          (matchesFilter ? "" : " is-hidden") +
          (shouldSpanWide(proj, visibleProjects, matchesFilter) ? " project-card--wide" : "")
      );
      card.setAttribute("data-categories", proj.categories.join(","));

      const header = createEl("div", "project-card__header");
      const meta = createEl("div");
      meta.appendChild(createEl("span", "project-type", proj.type[lang]));
      meta.appendChild(createEl("h3", "project-title", proj.title[lang]));
      header.appendChild(meta);

      if (proj.repoUrl) {
        const repoLink = createEl("a", "repo-link");
        repoLink.href = proj.repoUrl;
        repoLink.target = "_blank";
        repoLink.rel = "noopener noreferrer";
        repoLink.appendChild(createEl("span", null, dict.githubLabel));
        repoLink.appendChild(createExternalArrowSvg());
        header.appendChild(repoLink);
      }

      const ul = createEl("ul", "project-bullets");
      proj.bullets[lang].forEach((item) => {
        const li = createEl("li");
        if (item.prefix) {
          li.appendChild(createEl("strong", null, item.prefix + ": "));
        }
        li.appendChild(document.createTextNode(item.text));
        ul.appendChild(li);
      });

      const tags = createEl("div", "tag-list");
      proj.tags.forEach((tagName) => {
        tags.appendChild(createEl("span", "tech-tag", tagName));
      });

      card.append(header, ul, tags);
      host.appendChild(card);
    });
  }

  function renderExperience() {
    const host = document.getElementById("experience-list");
    if (!host) return;

    const lang = state.lang;
    host.replaceChildren();

    DATA.experience.forEach((job) => {
      const item = createEl(
        "article",
        "timeline-item" + (job.current ? " timeline-item--current" : "")
      );
      const marker = createEl("div", "timeline-marker");
      marker.setAttribute("aria-hidden", "true");

      const card = createEl("div", "timeline-card");
      const head = createEl("div", "timeline-head");
      const titleGroup = createEl("div");
      titleGroup.appendChild(createEl("h3", "timeline-role", job.role[lang]));
      titleGroup.appendChild(createEl("p", "timeline-org", job.org[lang]));

      const badge = createEl(
        "span",
        "period-badge" + (job.current ? " period-badge--active" : ""),
        job.period[lang]
      );

      head.append(titleGroup, badge);
      card.append(head, createEl("p", "timeline-desc", job.desc[lang]));
      item.append(marker, card);
      host.appendChild(item);
    });
  }

  function renderSkills() {
    const host = document.getElementById("skills-grid");
    if (!host) return;

    const lang = state.lang;
    host.replaceChildren();

    const visibleSkills = DATA.skills.filter(
      (group) => state.skillFilter === "all" || state.skillFilter === group.domain
    );

    DATA.skills.forEach((group) => {
      const matchesFilter = state.skillFilter === "all" || state.skillFilter === group.domain;

      const card = createEl(
        "article",
        "skill-card" +
          (matchesFilter ? "" : " is-hidden") +
          (shouldSpanWide(group, visibleSkills, matchesFilter) ? " skill-card--wide" : "")
      );
      card.setAttribute("data-skill-domain", group.domain);

      const head = createEl("div", "skill-card__head");
      head.appendChild(createEl("h3", null, group.title[lang]));
      head.appendChild(createEl("span", "skill-count", String(group.items.length)));

      const chips = createEl("div", "skill-chips");
      group.items.forEach((skill) => {
        chips.appendChild(createEl("span", "skill-chip", skill));
      });

      card.append(head, chips);
      host.appendChild(card);
    });
  }

  function applyLanguage(lang) {
    state.lang = lang;
    applyStaticTranslations(lang);
    renderPipeline();
    renderProjects();
    renderExperience();
    renderSkills();

    try {
      localStorage.setItem("resume_lang", lang);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  async function copyText(text) {
    const prefix = DATA.ui[state.lang].copiedToast;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(prefix + text);
        return;
      }
    } catch (_) {
      // Fall through to textarea fallback
    }

    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    try {
      document.execCommand("copy");
      showToast(prefix + text);
    } finally {
      document.body.removeChild(helper);
    }
  }

  function bindEvents() {
    const langToggle = document.getElementById("lang-toggle");
    if (langToggle) {
      langToggle.addEventListener("click", () => {
        applyLanguage(state.lang === "en" ? "fa" : "en");
      });
    }

    const themeToggle = document.getElementById("theme-toggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", () => {
        applyTheme(state.theme === "dark" ? "light" : "dark");
      });
    }

    const printBtn = document.getElementById("print-btn");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }

    document.querySelectorAll(".pipeline-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const selected = tab.getAttribute("data-pipeline");
        if (!selected || !DATA.pipelines[selected]) return;
        state.pipeline = selected;
        state.stageIndex = 0;
        document.querySelectorAll(".pipeline-tab").forEach((t) => {
          const isMatch = t === tab;
          t.classList.toggle("is-active", isMatch);
          t.setAttribute("aria-selected", String(isMatch));
        });
        renderPipeline();
      });
    });

    document.querySelectorAll("#project-filters .filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.projectFilter = btn.getAttribute("data-filter") || "all";
        document.querySelectorAll("#project-filters .filter-chip").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        renderProjects();
      });
    });

    document.querySelectorAll("#skill-filters .filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.skillFilter = btn.getAttribute("data-skill-filter") || "all";
        document.querySelectorAll("#skill-filters .filter-chip").forEach((b) => {
          b.classList.toggle("is-active", b === btn);
        });
        renderSkills();
      });
    });

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const value = btn.getAttribute("data-copy");
        if (value) copyText(value);
      });
    });

    const menuToggle = document.getElementById("mobile-menu-toggle");
    const drawer = document.getElementById("mobile-drawer");
    if (menuToggle && drawer) {
      menuToggle.addEventListener("click", () => {
        const expanded = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!expanded));
        drawer.hidden = expanded;
      });

      drawer.querySelectorAll(".mobile-nav-link").forEach((link) => {
        link.addEventListener("click", () => {
          menuToggle.setAttribute("aria-expanded", "false");
          drawer.hidden = true;
        });
      });
    }

    if ("IntersectionObserver" in window) {
      const navLinks = Array.from(document.querySelectorAll(".main-nav .nav-link"));
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
            });
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );

      document.querySelectorAll("main section[id]").forEach((sec) => observer.observe(sec));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getInitialTheme());
    applyLanguage(getInitialLang());
    bindEvents();
  });
})();
