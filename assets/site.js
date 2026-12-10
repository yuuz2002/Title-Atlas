(() => {
  "use strict";

  const JSON_CACHE = new Map();
  const SUPPORTED_LANGUAGES = new Set(["en", "zh-Hant"]);

  function normalizeLanguage(value) {
    return SUPPORTED_LANGUAGES.has(value) ? value : "en";
  }

  function getLanguage() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("lang");
    if (SUPPORTED_LANGUAGES.has(fromUrl)) return fromUrl;
    return normalizeLanguage(localStorage.getItem("title-atlas-language"));
  }

  function interpolate(template, values = {}) {
    return Object.entries(values).reduce(
      (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
      template
    );
  }

  function localizeDataOptions() {
    document.querySelectorAll("[data-localize-category]").forEach((option) => {
      option.textContent = Site.categoryLabel(option.dataset.localizeCategory);
    });
    document.querySelectorAll("[data-localize-medium]").forEach((option) => {
      option.textContent = Site.mediumLabel(option.dataset.localizeMedium);
    });
  }

  const Site = {
    language: "en",

    t(key, values = {}) {
      const dictionary = window.SiteI18N[this.language] || window.SiteI18N.en;
      const template = dictionary[key] ?? window.SiteI18N.en[key] ?? key;
      return interpolate(template, values);
    },

    async loadJSON(path) {
      if (!JSON_CACHE.has(path)) {
        const request = fetch(path, { cache: "no-cache" }).then((response) => {
          if (!response.ok) {
            throw new Error(`Could not load ${path}: ${response.status}`);
          }
          return response.json();
        });
        JSON_CACHE.set(path, request);
      }
      return JSON_CACHE.get(path);
    },

    categoryLabel(code, language = this.language) {
      const manifest = this.manifest;
      return (
        manifest?.categoryLabels?.[code]?.[language === "zh-Hant" ? "zh" : "en"] ??
        code
      );
    },

    categoryDefinition(code, language = this.language) {
      const manifest = this.manifest;
      const field = language === "zh-Hant" ? "definition_zh" : "definition_en";
      return manifest?.categoryLabels?.[code]?.[field] ?? "";
    },

    mediumLabel(code, language = this.language) {
      const manifest = this.manifest;
      return (
        manifest?.mediumLabels?.[code]?.[language === "zh-Hant" ? "zh" : "en"] ??
        code
      );
    },

    lengthLabel(code, language = this.language) {
      const manifest = this.manifest;
      return (
        manifest?.lengthLabels?.[code]?.[language === "zh-Hant" ? "zh" : "en"] ??
        code
      );
    },

    setLanguage(language, persist = true) {
      this.language = normalizeLanguage(language);
      if (persist) {
        localStorage.setItem("title-atlas-language", this.language);
      }
      document.documentElement.lang = this.language;
      document.querySelectorAll("[data-i18n]").forEach((element) => {
        element.textContent = this.t(element.dataset.i18n);
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
        element.setAttribute(
          "placeholder",
          this.t(element.dataset.i18nPlaceholder)
        );
      });
      document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
        element.setAttribute(
          "aria-label",
          this.t(element.dataset.i18nAriaLabel)
        );
      });
      if (this.manifest) localizeDataOptions();
      const params = new URLSearchParams(window.location.search);
      if (this.language === "zh-Hant") params.set("lang", "zh-Hant");
      else params.delete("lang");
      const nextUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }${window.location.hash}`;
      window.history.replaceState({}, "", nextUrl);
      const switchButton = document.querySelector("[data-language-switch]");
      if (switchButton) {
        switchButton.textContent = this.t("lang.switch");
        switchButton.setAttribute("aria-label", this.t("lang.switchLabel"));
        switchButton.setAttribute("aria-pressed", String(this.language === "zh-Hant"));
      }
      document.dispatchEvent(
        new CustomEvent("languagechange", { detail: { language: this.language } })
      );
    },

    searchHref(term, extra = {}) {
      const params = new URLSearchParams();
      params.set("q", term);
      Object.entries(extra).forEach(([key, value]) => {
        if (value !== "" && value != null) params.set(key, value);
      });
      if (this.language === "zh-Hant") params.set("lang", "zh-Hant");
      return `index.html?${params.toString()}#explore`;
    },

    formatPercent(value, digits = 1) {
      return `${Number(value).toFixed(digits)}%`;
    },

    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },

    svg(name, attributes = {}) {
      const element = document.createElementNS(
        "http://www.w3.org/2000/svg",
        name
      );
      Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
      return element;
    },

    svgText(attributes, text) {
      const element = this.svg("text", attributes);
      element.textContent = text;
      return element;
    },

    downloadCSV(filename, rows, columns) {
      const escape = (value) => {
        const text = String(value ?? "");
        return /[",\n\r]/.test(text)
          ? `"${text.replaceAll('"', '""')}"`
          : text;
      };
      const lines = [
        columns.map((column) => escape(column.label)).join(","),
        ...rows.map((row) =>
          columns.map((column) => escape(row[column.key])).join(",")
        )
      ];
      const blob = new Blob(["\ufeff", lines.join("\r\n")], {
        type: "text/csv;charset=utf-8"
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    },

    showError(container) {
      container.replaceChildren();
      const message = document.createElement("div");
      message.className = "chart-empty";
      message.setAttribute("role", "alert");
      message.textContent = Site.t("common.dataError");
      container.appendChild(message);
    }
  };

  Site.language = getLanguage();
  window.Site = Site;

  document.addEventListener("DOMContentLoaded", async () => {
    Site.setLanguage(Site.language, false);

    const switchButton = document.querySelector("[data-language-switch]");
    switchButton?.addEventListener("click", () => {
      Site.setLanguage(Site.language === "en" ? "zh-Hant" : "en");
    });

    const navToggle = document.querySelector("[data-nav-toggle]");
    const nav = document.getElementById("site-navigation");
    navToggle?.addEventListener("click", () => {
      const open = nav?.classList.toggle("is-open") ?? false;
      navToggle.setAttribute("aria-expanded", String(open));
    });

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".site-nav a").forEach((link) => {
      const target = link.getAttribute("href")?.split("?")[0];
      if (target === currentPage) link.setAttribute("aria-current", "page");
    });

    try {
      Site.manifest = await Site.loadJSON("data/web/manifest.json");
      localizeDataOptions();
      document.dispatchEvent(new CustomEvent("site:ready"));
    } catch (error) {
      console.error(error);
      document.querySelectorAll("[data-data-view]").forEach((container) => {
        Site.showError(container);
      });
    }
  });
})();
