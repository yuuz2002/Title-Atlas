(() => {
  "use strict";

  const MEDIA_ORDER = ["book", "film", "television"];
  const CATEGORY_ORDER = [
    "literal",
    "transcreation",
    "phonetic_proper_name",
    "composite_mixed",
    "retained_original"
  ];
  const LENGTH_ORDER = ["1", "2", "3", "4+"];
  const PAGE_SIZE = 20;
  const SHORT_CATEGORY_LABELS = {
    en: {
      literal: "Literal",
      transcreation: "Transcreation",
      phonetic_proper_name: "Phonetic",
      composite_mixed: "Mixed",
      retained_original: "Retained"
    },
    "zh-Hant": {
      literal: "直譯",
      transcreation: "創意改寫",
      phonetic_proper_name: "音譯／專名",
      composite_mixed: "混合",
      retained_original: "保留原題"
    }
  };

  const elements = {};
  let corpus = [];
  let state = {};

  function initElements() {
    [
      "searchInput",
      "categoryFilter",
      "mediumFilter",
      "checkedFilter",
      "lengthFilter",
      "resetFilters",
      "resultStatus",
      "activeFilters",
      "sankeyMin",
      "sankeyMinOutput",
      "sankeyLabels",
      "resetSankey",
      "sankeyFlowStatus",
      "sankeyChart",
      "sankeyLegend",
      "treemapChart",
      "heatmapChart",
      "heatmapLegend",
      "heatmapMeasure",
      "tableBody",
      "tableCount",
      "previousPage",
      "nextPage",
      "pageStatus",
      "exportTable",
      "selectionPanel"
    ].forEach((id) => {
      elements[id] = document.getElementById(id);
    });
  }

  function initState() {
    const params = new URLSearchParams(window.location.search);
    state = {
      q: params.get("q") || "",
      category: CATEGORY_ORDER.includes(params.get("category"))
        ? params.get("category")
        : "",
      medium: MEDIA_ORDER.includes(params.get("type"))
        ? params.get("type")
        : "",
      checked: ["yes", "no"].includes(params.get("checked"))
        ? params.get("checked")
        : "",
      length: ["single_word", "multi_word", "three_or_fewer", "over_three", ...LENGTH_ORDER].includes(
        params.get("length")
      )
        ? params.get("length")
        : "",
      focusCategory: CATEGORY_ORDER.includes(params.get("focus_category"))
        ? params.get("focus_category")
        : "",
      focusMedium: MEDIA_ORDER.includes(params.get("focus_type"))
        ? params.get("focus_type")
        : "",
      focusLength: LENGTH_ORDER.includes(params.get("focus_length"))
        ? params.get("focus_length")
        : "",
      selected: params.get("selected") || "",
      sort: ["id", "source", "target", "medium", "category", "wordCount", "checked"].includes(
        params.get("sort")
      )
        ? params.get("sort")
        : "id",
      dir: params.get("dir") === "desc" ? "desc" : "asc",
      page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
      sankeyMin: Site.clamp(
        Number.parseInt(params.get("flow") || "1", 10) || 1,
        1,
        100000
      ),
      sankeyLabels: params.get("sankey_labels") === "1",
      heatmapMeasure: params.get("measure") === "count" ? "count" : "percent"
    };
  }

  function readControls() {
    elements.searchInput.value = state.q;
    elements.categoryFilter.value = state.category;
    elements.mediumFilter.value = state.medium;
    elements.checkedFilter.value = state.checked;
    elements.lengthFilter.value = state.length;
    elements.sankeyMin.value = String(state.sankeyMin);
    elements.sankeyMinOutput.value = String(state.sankeyMin);
    elements.sankeyLabels.checked = state.sankeyLabels;
    elements.heatmapMeasure.value = state.heatmapMeasure;
  }

  function syncUrl(mode = "replace") {
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.category) params.set("category", state.category);
    if (state.medium) params.set("type", state.medium);
    if (state.checked) params.set("checked", state.checked);
    if (state.length) params.set("length", state.length);
    if (state.focusCategory) {
      params.set("focus_category", state.focusCategory);
    }
    if (state.focusMedium) params.set("focus_type", state.focusMedium);
    if (state.focusLength) params.set("focus_length", state.focusLength);
    if (state.selected) params.set("selected", state.selected);
    if (state.sort !== "id") params.set("sort", state.sort);
    if (state.dir !== "asc") params.set("dir", state.dir);
    if (state.page > 1) params.set("page", String(state.page));
    if (state.sankeyMin > 1) params.set("flow", String(state.sankeyMin));
    if (state.sankeyLabels) params.set("sankey_labels", "1");
    if (state.heatmapMeasure !== "percent") {
      params.set("measure", state.heatmapMeasure);
    }
    if (Site.language === "zh-Hant") params.set("lang", "zh-Hant");
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${
      window.location.hash
    }`;
    window.history[mode === "push" ? "pushState" : "replaceState"]({}, "", next);
  }

  function updateFromControls(resetPage = true) {
    state.q = elements.searchInput.value.trim();
    state.category = elements.categoryFilter.value;
    state.medium = elements.mediumFilter.value;
    state.checked = elements.checkedFilter.value;
    state.length = elements.lengthFilter.value;
    clearFocus();
    if (resetPage) state.page = 1;
    syncUrl();
    renderAll();
  }

  function matchesLength(record, filter) {
    if (!filter) return true;
    if (filter === "single_word") return record.wordCount === 1;
    if (filter === "multi_word") return record.wordCount !== 1;
    if (filter === "three_or_fewer") return record.wordCount <= 3;
    if (filter === "over_three") return record.wordCount > 3;
    return record.lengthBand === filter;
  }

  function getFilteredRows() {
    const query = state.q.toLocaleLowerCase();
    return corpus.filter((record) => {
      if (state.category && record.category !== state.category) return false;
      if (state.medium && record.medium !== state.medium) return false;
      if (state.checked === "yes" && !record.checked) return false;
      if (state.checked === "no" && record.checked) return false;
      if (!matchesLength(record, state.length)) return false;
      if (!query) return true;
      return [record.id, record.source, record.target]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query);
    });
  }

  function hasFocus() {
    return Boolean(state.focusCategory || state.focusMedium || state.focusLength);
  }

  function clearFocus() {
    state.focusCategory = "";
    state.focusMedium = "";
    state.focusLength = "";
  }

  function getFocusedRows(rows = getFilteredRows()) {
    return rows.filter((record) => {
      if (state.focusCategory && record.category !== state.focusCategory) {
        return false;
      }
      if (state.focusMedium && record.medium !== state.focusMedium) return false;
      if (state.focusLength && record.lengthBand !== state.focusLength) {
        return false;
      }
      return true;
    });
  }

  function applyFocus({ category = "", medium = "", length = "" }) {
    const sameFocus =
      state.focusCategory === category &&
      state.focusMedium === medium &&
      state.focusLength === length;
    state.focusCategory = sameFocus ? "" : category;
    state.focusMedium = sameFocus ? "" : medium;
    state.focusLength = sameFocus ? "" : length;
    state.selected = "";
    state.page = 1;
    syncUrl("push");
    renderAll();
  }

  function focusMatchesCategory(category) {
    return !state.focusCategory || state.focusCategory === category;
  }

  function focusMatchesMedium(medium) {
    return !state.focusMedium || state.focusMedium === medium;
  }

  function focusMatchesLength(length) {
    return !state.focusLength || state.focusLength === length;
  }

  function categoryColor(code) {
    return getComputedStyle(document.documentElement)
      .getPropertyValue(`--cat-${code}`)
      .trim();
  }

  function shortCategoryLabel(code) {
    return SHORT_CATEGORY_LABELS[Site.language]?.[code] ?? Site.categoryLabel(code);
  }

  function createEmpty(container, minimumHeight = 300) {
    container.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "chart-empty";
    empty.style.minHeight = `${minimumHeight}px`;
    empty.textContent = Site.t("common.empty");
    container.appendChild(empty);
  }

  function setActiveSortButtons() {
    document.querySelectorAll("[data-sort]").forEach((button) => {
      const active = button.dataset.sort === state.sort;
      button.setAttribute(
        "aria-sort",
        active ? (state.dir === "asc" ? "ascending" : "descending") : "none"
      );
    });
  }

  function renderResultLine(rows) {
    const focusedCount = getFocusedRows(rows).length;
    let status = `${Site.t("result.visible", {
      n: rows.length
    })} ${Site.t("result.total")}`;
    if (hasFocus()) {
      status += ` · ${Site.t("result.focused", { n: focusedCount })}`;
    }
    elements.resultStatus.textContent = status;
    elements.activeFilters.replaceChildren();
    const chips = [];
    if (state.q) chips.push(`“${state.q}”`);
    if (state.category) {
      chips.push(Site.categoryLabel(state.category));
    }
    if (state.medium) chips.push(Site.mediumLabel(state.medium));
    if (state.checked) {
      chips.push(
        state.checked === "yes"
          ? Site.t("filter.checkedYes")
          : Site.t("filter.checkedNo")
      );
    }
    if (state.length) chips.push(Site.lengthLabel(state.length));
    if (!chips.length && !hasFocus()) return;
    if (chips.length) {
      const label = document.createElement("span");
      label.textContent = Site.t("result.filters");
      elements.activeFilters.appendChild(label);
      chips.forEach((text) => {
        const chip = document.createElement("span");
        chip.className = "filter-chip";
        chip.textContent = text;
        elements.activeFilters.appendChild(chip);
      });
    }
    if (hasFocus()) {
      const focusLabel = document.createElement("span");
      focusLabel.textContent = Site.t("focus.label");
      elements.activeFilters.appendChild(focusLabel);
      [
        state.focusCategory ? Site.categoryLabel(state.focusCategory) : "",
        state.focusMedium ? Site.mediumLabel(state.focusMedium) : "",
        state.focusLength ? Site.lengthLabel(state.focusLength) : ""
      ]
        .filter(Boolean)
        .forEach((text) => {
          const chip = document.createElement("span");
          chip.className = "filter-chip focus-chip";
          chip.textContent = text;
          elements.activeFilters.appendChild(chip);
        });
      const focusChip = document.createElement("button");
      focusChip.type = "button";
      focusChip.className = "filter-chip filter-clear";
      focusChip.textContent = `${Site.t("focus.clear")} ×`;
      focusChip.addEventListener("click", () => {
        clearFocus();
        state.page = 1;
        syncUrl("push");
        renderAll();
      });
      elements.activeFilters.appendChild(focusChip);
    }
  }

  function appendWrappedSvgText(group, text, x, y, anchor, maxChars, lineHeight = 14) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = "";
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > maxChars && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    });
    if (current) lines.push(current);
    const element = Site.svg("text", {
      x,
      y,
      "text-anchor": anchor,
      class: "svg-text svg-node-title"
    });
    lines.forEach((line, index) => {
      const tspan = Site.svg("tspan", {
        x,
        dy: index === 0 ? "0" : String(lineHeight)
      });
      tspan.textContent = line;
      element.appendChild(tspan);
    });
    group.appendChild(element);
    return lines.length;
  }

  function renderLegend(container, categories = CATEGORY_ORDER) {
    container.replaceChildren();
    categories.forEach((category) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "legend-item legend-button";
      item.setAttribute("aria-pressed", String(state.focusCategory === category));
      item.setAttribute(
        "aria-label",
        `${Site.categoryLabel(category)}. ${Site.t("focus.select")}`
      );
      item.style.setProperty("--category-color", `var(--cat-${category})`);
      item.classList.toggle("is-active", state.focusCategory === category);
      item.classList.toggle(
        "is-dimmed",
        Boolean(state.focusCategory && state.focusCategory !== category)
      );
      const swatch = document.createElement("span");
      swatch.className = "legend-swatch";
      swatch.style.setProperty("--category-color", `var(--cat-${category})`);
      const label = document.createElement("span");
      label.textContent = shortCategoryLabel(category);
      item.append(swatch, label);
      item.addEventListener("click", () => {
        applyFocus({ category });
      });
      container.appendChild(item);
    });
  }

  function clickableAnchor(href, ariaLabel, onClick) {
    const anchor = Site.svg("a", { href, "aria-label": ariaLabel });
    anchor.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      event.preventDefault();
      onClick();
    });
    return anchor;
  }

  function updateSankeyStatus(flows, titles) {
    elements.sankeyFlowStatus.textContent = Site.t("sankey.status", {
      flows,
      titles
    });
  }

  function updateSankeyRange(maxFlow) {
    const maximum = Math.max(1, maxFlow);
    elements.sankeyMin.max = String(maximum);
    if (state.sankeyMin > maximum) {
      state.sankeyMin = maximum;
      syncUrl();
    }
    elements.sankeyMin.value = String(state.sankeyMin);
    elements.sankeyMinOutput.value = String(state.sankeyMin);
  }

  function renderSankey(rows) {
    const container = elements.sankeyChart;
    if (!rows.length) {
      updateSankeyRange(1);
      updateSankeyStatus(0, 0);
      createEmpty(container, 390);
      renderLegend(elements.sankeyLegend);
      return;
    }

    const counts = new Map();
    rows.forEach((row) => {
      const key = `${row.medium}|${row.category}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    updateSankeyRange(Math.max(...counts.values()));
    const links = [];
    MEDIA_ORDER.forEach((medium) => {
      CATEGORY_ORDER.forEach((category) => {
        const value = counts.get(`${medium}|${category}`) || 0;
        if (value >= state.sankeyMin) {
          links.push({ medium, category, value });
        }
      });
    });

    if (!links.length) {
      updateSankeyStatus(0, 0);
      createEmpty(container, 390);
      renderLegend(elements.sankeyLegend);
      return;
    }
    updateSankeyStatus(
      links.length,
      links.reduce((sum, link) => sum + link.value, 0)
    );

    const sourceTotals = new Map(MEDIA_ORDER.map((medium) => [medium, 0]));
    const targetTotals = new Map(CATEGORY_ORDER.map((category) => [category, 0]));
    links.forEach((link) => {
      sourceTotals.set(link.medium, sourceTotals.get(link.medium) + link.value);
      targetTotals.set(
        link.category,
        targetTotals.get(link.category) + link.value
      );
    });
    const sources = MEDIA_ORDER.filter((medium) => sourceTotals.get(medium) > 0);
    const targets = CATEGORY_ORDER.filter(
      (category) => targetTotals.get(category) > 0
    );
    const total = links.reduce((sum, link) => sum + link.value, 0);
    const width = Math.max(container.clientWidth, 320);
    const height = 430;
    const top = 54;
    const bottom = 22;
    const gap = 15;
    const available = height - top - bottom;
    const leftX = Math.max(76, Math.min(162, width * 0.2));
    const rightX = width - leftX - 18;
    const nodeWidth = 18;
    const usable = available - gap * (Math.max(sources.length, targets.length) - 1);
    const unit = usable / total;
    const sourceY = new Map();
    const targetY = new Map();

    let cursor = top;
    sources.forEach((medium) => {
      sourceY.set(medium, cursor);
      cursor += sourceTotals.get(medium) * unit + gap;
    });
    cursor = top;
    targets.forEach((category) => {
      targetY.set(category, cursor);
      cursor += targetTotals.get(category) * unit + gap;
    });

    const sourceOffsets = new Map(sources.map((medium) => [medium, 0]));
    const targetOffsets = new Map(targets.map((category) => [category, 0]));
    const svg = Site.svg("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-labelledby": "sankey-title sankey-desc"
    });
    const accessibleTitle = Site.svg("title", { id: "sankey-title" });
    accessibleTitle.textContent = Site.t("sankey.title");
    const accessibleDescription = Site.svg("desc", { id: "sankey-desc" });
    accessibleDescription.textContent = `${rows.length} records; ${links.length} visible flows; ${links.reduce(
      (sum, link) => sum + link.value,
      0
    )} titles.`;
    svg.append(
      accessibleTitle,
      accessibleDescription,
      Site.svgText(
        { x: leftX - nodeWidth / 2, y: 30, "text-anchor": "middle", class: "svg-muted", "font-size": "11" },
        Site.t("sankey.source")
      ),
      Site.svgText(
        { x: rightX + nodeWidth / 2, y: 30, "text-anchor": "middle", class: "svg-muted", "font-size": "11" },
        Site.t("sankey.target")
      )
    );

    links
      .slice()
      .sort(
        (a, b) =>
          sources.indexOf(a.medium) - sources.indexOf(b.medium) ||
          targets.indexOf(a.category) - targets.indexOf(b.category)
      )
      .forEach((link) => {
        const sy = sourceY.get(link.medium) + sourceOffsets.get(link.medium);
        const ty = targetY.get(link.category) + targetOffsets.get(link.category);
        const sh = link.value * unit;
        const th = link.value * unit;
        sourceOffsets.set(link.medium, sourceOffsets.get(link.medium) + sh);
        targetOffsets.set(link.category, targetOffsets.get(link.category) + th);
        const x1 = leftX + nodeWidth;
        const x2 = rightX;
        const mid = (x1 + x2) / 2;
        const path = Site.svg("path", {
          d: [
            `M ${x1} ${sy}`,
            `C ${mid} ${sy}, ${mid} ${ty}, ${x2} ${ty}`,
            `L ${x2} ${ty + th}`,
            `C ${mid} ${ty + th}, ${mid} ${sy + sh}, ${x1} ${sy + sh}`,
            "Z"
          ].join(" "),
          fill: categoryColor(link.category),
          class: "sankey-link",
          "data-value": String(link.value),
          "data-medium": link.medium,
          "data-category": link.category
        });
        const title = Site.svg("title");
        title.textContent = `${Site.mediumLabel(link.medium)} → ${Site.categoryLabel(
          link.category
        )}: ${link.value}`;
        path.appendChild(title);
        const params = new URLSearchParams();
        params.set("focus_type", link.medium);
        params.set("focus_category", link.category);
        const anchor = clickableAnchor(
          `?${params.toString()}#explore`,
          title.textContent,
          () => {
            applyFocus({
              category: link.category,
              medium: link.medium
            });
          }
        );
        anchor.classList.add("sankey-link-wrap");
        anchor.classList.toggle(
          "is-dimmed",
          !focusMatchesCategory(link.category) ||
            !focusMatchesMedium(link.medium)
        );
        anchor.appendChild(path);
        if (state.sankeyLabels && sh >= 15) {
          const flowLabel = Site.svgText(
            {
              x: mid,
              y: (sy + sh / 2 + ty + th / 2) / 2,
              "text-anchor": "middle",
              "dominant-baseline": "middle",
              class: "sankey-flow-label"
            },
            String(link.value)
          );
          anchor.appendChild(flowLabel);
        }
        svg.appendChild(anchor);
      });

    sources.forEach((medium) => {
      const y = sourceY.get(medium);
      const h = sourceTotals.get(medium) * unit;
      const group = Site.svg("g", { class: "sankey-node" });
      const rect = Site.svg("rect", {
        x: leftX,
        y,
        width: nodeWidth,
        height: Math.max(2, h),
        rx: 4,
        fill: "var(--forest)"
      });
      const title = Site.svg("title");
      title.textContent = `${Site.mediumLabel(medium)}: ${sourceTotals.get(medium)}`;
      rect.appendChild(title);
      group.appendChild(rect);
      appendWrappedSvgText(
        group,
        Site.mediumLabel(medium),
        leftX - 10,
        y + Math.min(14, Math.max(10, h / 2)),
        "end",
        16
      );
      group.appendChild(
        Site.svgText(
          {
            x: leftX - 10,
            y: y + Math.min(14, Math.max(10, h / 2)) + 15,
            "text-anchor": "end",
            class: "svg-muted svg-node-meta"
          },
          String(sourceTotals.get(medium))
        )
      );
      const anchor = clickableAnchor(
        `?focus_type=${medium}#explore`,
        `${Site.mediumLabel(medium)}: ${sourceTotals.get(medium)}`,
        () => {
          applyFocus({ medium });
        }
      );
      anchor.classList.add("sankey-node-link");
      anchor.classList.toggle("is-dimmed", !focusMatchesMedium(medium));
      anchor.appendChild(group);
      svg.appendChild(anchor);
    });

    targets.forEach((category) => {
      const y = targetY.get(category);
      const h = targetTotals.get(category) * unit;
      const group = Site.svg("g", { class: "sankey-node" });
      const rect = Site.svg("rect", {
        x: rightX,
        y,
        width: nodeWidth,
        height: Math.max(2, h),
        rx: 4,
        fill: categoryColor(category)
      });
      const title = Site.svg("title");
      title.textContent = `${Site.categoryLabel(category)}: ${targetTotals.get(category)}`;
      rect.appendChild(title);
      group.appendChild(rect);
      appendWrappedSvgText(
        group,
        shortCategoryLabel(category),
        rightX + nodeWidth + 10,
        y + Math.min(14, Math.max(10, h / 2)),
        "start",
        Math.max(9, Math.floor((width - rightX - 34) / 6))
      );
      group.appendChild(
        Site.svgText(
          {
            x: rightX + nodeWidth + 10,
            y: y + Math.min(14, Math.max(10, h / 2)) + 15,
            "text-anchor": "start",
            class: "svg-muted svg-node-meta"
          },
          String(targetTotals.get(category))
        )
      );
      const anchor = clickableAnchor(
        `?focus_category=${category}#explore`,
        `${Site.categoryLabel(category)}: ${targetTotals.get(category)}`,
        () => {
          applyFocus({ category });
        }
      );
      anchor.classList.add("sankey-node-link");
      anchor.classList.toggle("is-dimmed", !focusMatchesCategory(category));
      anchor.appendChild(group);
      svg.appendChild(anchor);
    });

    container.replaceChildren(svg);
    renderLegend(elements.sankeyLegend);
  }

  function renderTreemap(rows) {
    const container = elements.treemapChart;
    if (!rows.length) {
      createEmpty(container, 390);
      return;
    }
    const mediumTotals = new Map(MEDIA_ORDER.map((medium) => [medium, 0]));
    const categoryCounts = new Map();
    rows.forEach((row) => {
      mediumTotals.set(row.medium, mediumTotals.get(row.medium) + 1);
      const key = `${row.medium}|${row.category}`;
      categoryCounts.set(key, (categoryCounts.get(key) || 0) + 1);
    });
    const media = MEDIA_ORDER.filter((medium) => mediumTotals.get(medium) > 0);
    if (!media.length) {
      createEmpty(container, 390);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = 420;
    const margin = 4;
    const gap = 10;
    const usableWidth = width - gap * (media.length - 1);
    const total = rows.length;
    const svg = Site.svg("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": Site.t("treemap.title")
    });
    let x = 0;
    media.forEach((medium) => {
      const mediumCount = mediumTotals.get(medium);
      const columnWidth = (usableWidth * mediumCount) / total;
      const categories = CATEGORY_ORDER.filter(
        (category) => (categoryCounts.get(`${medium}|${category}`) || 0) > 0
      );
      let y = 0;
      categories.forEach((category) => {
        const count = categoryCounts.get(`${medium}|${category}`) || 0;
        const cellHeight = (height * count) / mediumCount;
        const rect = Site.svg("rect", {
          x: x + margin / 2,
          y: y + margin / 2,
          width: Math.max(1, columnWidth - margin),
          height: Math.max(1, cellHeight - margin),
          rx: 5,
          fill: categoryColor(category),
          class: "treemap-cell",
          "data-value": String(count),
          "data-medium": medium,
          "data-category": category
        });
        const title = Site.svg("title");
        title.textContent = `${Site.mediumLabel(medium)} · ${Site.categoryLabel(
          category
        )}: ${count}`;
        rect.appendChild(title);
        if (cellHeight >= 36 && columnWidth >= 68) {
          rect.setAttribute("aria-label", title.textContent);
        }
        const anchor = clickableAnchor(
          `?focus_type=${medium}&focus_category=${category}#explore`,
          title.textContent,
          () => {
            applyFocus({ medium, category });
          }
        );
        anchor.classList.add("treemap-link");
        anchor.classList.toggle(
          "is-dimmed",
          !focusMatchesMedium(medium) || !focusMatchesCategory(category)
        );
        anchor.appendChild(rect);
        if (cellHeight >= 34) {
          const textGroup = Site.svg("g", { "pointer-events": "none" });
          const label = Site.svgText(
            {
              x: x + 10,
              y: y + 22,
              class: "svg-text svg-node-title",
              fill: "var(--surface)"
            },
            shortCategoryLabel(category)
          );
          const countText = Site.svgText(
            {
              x: x + 10,
              y: y + 38,
              class: "svg-node-meta",
              fill: "var(--surface)"
            },
            String(count)
          );
          label.style.fill = "var(--surface-strong)";
          countText.style.fill = "var(--surface-strong)";
          textGroup.append(label, countText);
          anchor.appendChild(textGroup);
        }
        svg.appendChild(anchor);
        y += cellHeight;
      });
      if (columnWidth >= 60) {
        const mediumLabel = Site.svgText(
          {
            x: x + columnWidth / 2,
            y: height - 8,
            "text-anchor": "middle",
            class: "svg-muted",
            "font-size": "11"
          },
          `${Site.mediumLabel(medium)} (${mediumCount})`
        );
        mediumLabel.style.paintOrder = "stroke";
        mediumLabel.style.stroke = "var(--surface)";
        mediumLabel.style.strokeWidth = "4px";
        svg.appendChild(mediumLabel);
      }
      x += columnWidth + gap;
    });
    container.replaceChildren(svg);
  }

  function renderHeatmap(rows) {
    const container = elements.heatmapChart;
    if (!rows.length) {
      createEmpty(container, 320);
      renderLegend(elements.heatmapLegend);
      return;
    }
    const counts = new Map();
    const rowTotals = new Map(LENGTH_ORDER.map((band) => [band, 0]));
    rows.forEach((row) => {
      const key = `${row.lengthBand}|${row.category}`;
      counts.set(key, (counts.get(key) || 0) + 1);
      rowTotals.set(row.lengthBand, rowTotals.get(row.lengthBand) + 1);
    });
    const maxCount = Math.max(...counts.values(), 1);
    const grid = document.createElement("div");
    grid.className = "heatmap";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", Site.t("heatmap.title"));

    const corner = document.createElement("div");
    corner.className = "heat-label corner";
    corner.textContent = Site.t("filter.length");
    grid.appendChild(corner);
    CATEGORY_ORDER.forEach((category) => {
      const label = document.createElement("button");
      label.type = "button";
      label.className = "heat-label column heat-axis-button";
      label.setAttribute(
        "aria-pressed",
        String(state.focusCategory === category)
      );
      label.classList.toggle("is-active", state.focusCategory === category);
      label.classList.toggle(
        "is-dimmed",
        Boolean(state.focusCategory && state.focusCategory !== category)
      );
      label.textContent = shortCategoryLabel(category);
      label.addEventListener("click", () => applyFocus({ category }));
      grid.appendChild(label);
    });

    LENGTH_ORDER.forEach((band) => {
      const label = document.createElement("button");
      label.type = "button";
      label.className = "heat-label heat-axis-button";
      label.setAttribute("aria-pressed", String(state.focusLength === band));
      label.classList.toggle("is-active", state.focusLength === band);
      label.classList.toggle(
        "is-dimmed",
        Boolean(state.focusLength && state.focusLength !== band)
      );
      label.textContent = `${Site.lengthLabel(band)} · ${Site.t("heatmap.rowTotal", {
        n: rowTotals.get(band)
      })}`;
      label.addEventListener("click", () => applyFocus({ length: band }));
      grid.appendChild(label);
      CATEGORY_ORDER.forEach((category) => {
        const count = counts.get(`${band}|${category}`) || 0;
        const total = rowTotals.get(band);
        const percent = total ? (count / total) * 100 : 0;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "heat-cell";
        button.dataset.count = String(count);
        button.dataset.category = category;
        button.dataset.length = band;
        button.style.setProperty("--category-color", `var(--cat-${category})`);
        button.classList.toggle(
          "is-dimmed",
          !focusMatchesCategory(category) || !focusMatchesLength(band)
        );
        const intensity =
          state.heatmapMeasure === "count"
            ? count / maxCount
            : Math.max(0.04, percent / 100);
        button.style.setProperty("--intensity", `${intensity * 100}%`);
        button.classList.toggle("is-strong", intensity > 0.56);
        button.setAttribute(
          "aria-label",
          Site.t("heatmap.cellAria", {
            category: Site.categoryLabel(category),
            length: Site.lengthLabel(band),
            count,
            percent: percent.toFixed(1)
          })
        );
        const value = document.createElement("strong");
        value.textContent =
          state.heatmapMeasure === "count"
            ? String(count)
            : Site.formatPercent(percent);
        const meta = document.createElement("small");
        meta.textContent =
          state.heatmapMeasure === "count"
            ? `${Site.formatPercent(percent)} ${Site.t("table.target")}`
            : `${count} / ${total}`;
        button.append(value, meta);
        if (count) {
          button.addEventListener("click", () => {
            applyFocus({ category, length: band });
          });
        } else {
          button.disabled = true;
          button.style.opacity = "0.45";
        }
        grid.appendChild(button);
      });
    });
    container.replaceChildren(grid);
    renderLegend(elements.heatmapLegend);
  }

  function sortRows(rows) {
    const direction = state.dir === "asc" ? 1 : -1;
    return rows.slice().sort((a, b) => {
      let left = a[state.sort];
      let right = b[state.sort];
      if (state.sort === "medium" || state.sort === "category") {
        left =
          state.sort === "medium"
            ? Site.mediumLabel(left)
            : Site.categoryLabel(left);
        right =
          state.sort === "medium"
            ? Site.mediumLabel(right)
            : Site.categoryLabel(right);
      }
      if (state.sort === "checked") {
        left = Number(left);
        right = Number(right);
      }
      if (state.sort === "wordCount") {
        left = Number(left);
        right = Number(right);
      }
      if (typeof left === "number" && typeof right === "number") {
        return (left - right) * direction;
      }
      return String(left).localeCompare(String(right), Site.language) * direction;
    });
  }

  function makeCell(text, className = "") {
    const cell = document.createElement("td");
    if (className) cell.className = className;
    cell.textContent = text;
    return cell;
  }

  function renderTable(rows) {
    const sortedRows = sortRows(rows);
    const pages = Math.max(1, Math.ceil(sortedRows.length / PAGE_SIZE));
    state.page = Site.clamp(state.page, 1, pages);
    const start = (state.page - 1) * PAGE_SIZE;
    const pageRows = sortedRows.slice(start, start + PAGE_SIZE);
    elements.tableBody.replaceChildren();

    if (!pageRows.length) {
      const tr = document.createElement("tr");
      const td = makeCell(Site.t("table.empty"));
      td.colSpan = 7;
      tr.appendChild(td);
      elements.tableBody.appendChild(tr);
    }

    pageRows.forEach((record) => {
      const tr = document.createElement("tr");
      tr.dataset.id = record.id;
      if (record.id === state.selected) tr.classList.add("is-selected");
      tr.addEventListener("click", () => selectRecord(record.id));

      const idCell = makeCell(record.id, "id-cell");
      const sourceCell = document.createElement("td");
      sourceCell.className = "source-cell";
      const sourceLink = document.createElement("a");
      sourceLink.href = Site.searchHref(record.source);
      sourceLink.textContent = record.source;
      sourceLink.addEventListener("click", (event) => event.stopPropagation());
      sourceCell.appendChild(sourceLink);

      const targetCell = document.createElement("td");
      targetCell.className = "target-cell";
      const targetLink = document.createElement("a");
      targetLink.href = Site.searchHref(record.target);
      targetLink.textContent = record.target;
      targetLink.addEventListener("click", (event) => event.stopPropagation());
      targetCell.appendChild(targetLink);

      const mediumCell = makeCell(Site.mediumLabel(record.medium));
      const categoryCell = document.createElement("td");
      const categoryBadge = document.createElement("span");
      categoryBadge.className = "badge";
      categoryBadge.style.setProperty("--category-color", `var(--cat-${record.category})`);
      categoryBadge.textContent = Site.categoryLabel(record.category);
      categoryCell.appendChild(categoryBadge);
      const lengthCell = makeCell(
        `${record.wordCount} · ${Site.lengthLabel(record.lengthBand)}`
      );
      const checkedCell = makeCell(
        record.checked ? Site.t("table.yes") : Site.t("table.no")
      );
      tr.append(
        idCell,
        sourceCell,
        targetCell,
        mediumCell,
        categoryCell,
        lengthCell,
        checkedCell
      );
      elements.tableBody.appendChild(tr);
    });

    elements.pageStatus.textContent = Site.t("table.page", {
      page: state.page,
      pages
    });
    elements.previousPage.disabled = state.page <= 1;
    elements.nextPage.disabled = state.page >= pages;
    elements.tableCount.textContent = Site.t("result.visible", {
      n: sortedRows.length
    });
    setActiveSortButtons();
    renderSelection();
  }

  function selectRecord(id) {
    state.selected = state.selected === id ? "" : id;
    syncUrl("push");
    document.querySelectorAll("#tableBody tr").forEach((row) => {
      row.classList.toggle("is-selected", row.dataset.id === state.selected);
    });
    renderSelection();
  }

  function renderSelection() {
    const record = corpus.find((row) => row.id === state.selected);
    elements.selectionPanel.replaceChildren();
    elements.selectionPanel.classList.toggle("is-empty", !record);
    if (!record) return;
    elements.selectionPanel.style.setProperty(
      "--category-color",
      `var(--cat-${record.category})`
    );
    const heading = document.createElement("h3");
    heading.textContent = Site.t("selection.title");
    elements.selectionPanel.appendChild(heading);
    const grid = document.createElement("div");
    grid.className = "selection-grid";
    [
      [Site.t("selection.id"), record.id],
      [Site.t("selection.medium"), Site.mediumLabel(record.medium)],
      [Site.t("selection.strategy"), Site.categoryLabel(record.category)],
      [
        Site.t("selection.length"),
        `${record.wordCount} · ${Site.lengthLabel(record.lengthBand)}`
      ]
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      const key = document.createElement("span");
      const output = document.createElement("strong");
      key.textContent = label;
      output.textContent = value;
      item.append(key, output);
      grid.appendChild(item);
    });
    const pair = document.createElement("p");
    pair.className = "chart-caption";
    const source = document.createElement("a");
    source.href = Site.searchHref(record.source);
    source.textContent = record.source;
    const arrow = document.createTextNode(" → ");
    const target = document.createElement("a");
    target.href = Site.searchHref(record.target);
    target.textContent = record.target;
    pair.append(source, arrow, target);
    elements.selectionPanel.append(grid, pair);
  }

  function renderAll() {
    const rows = getFilteredRows();
    const focusedRows = getFocusedRows(rows);
    if (
      state.selected &&
      !focusedRows.some((record) => record.id === state.selected)
    ) {
      state.selected = "";
    }
    renderResultLine(rows);
    renderSankey(rows);
    renderTreemap(rows);
    renderHeatmap(rows);
    renderTable(focusedRows);
    syncUrl();
  }

  function bindEvents() {
    let searchTimer;
    elements.searchInput.addEventListener("input", () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => updateFromControls(), 140);
    });
    [
      elements.categoryFilter,
      elements.mediumFilter,
      elements.checkedFilter,
      elements.lengthFilter
    ].forEach((select) => {
      select.addEventListener("change", () => updateFromControls());
    });
    elements.resetFilters.addEventListener("click", () => {
      state.q = "";
      state.category = "";
      state.medium = "";
      state.checked = "";
      state.length = "";
      state.sankeyMin = 1;
      state.sankeyLabels = false;
      clearFocus();
      state.selected = "";
      state.page = 1;
      readControls();
      syncUrl("push");
      renderAll();
    });
    elements.sankeyMin.addEventListener("input", () => {
      state.sankeyMin = Number(elements.sankeyMin.value);
      elements.sankeyMinOutput.value = String(state.sankeyMin);
      syncUrl();
      renderSankey(getFilteredRows());
    });
    elements.sankeyLabels.addEventListener("change", () => {
      state.sankeyLabels = elements.sankeyLabels.checked;
      syncUrl();
      renderSankey(getFilteredRows());
    });
    elements.resetSankey.addEventListener("click", () => {
      state.sankeyMin = 1;
      state.sankeyLabels = false;
      readControls();
      syncUrl("push");
      renderSankey(getFilteredRows());
    });
    elements.heatmapMeasure.addEventListener("change", () => {
      state.heatmapMeasure = elements.heatmapMeasure.value;
      syncUrl();
      renderHeatmap(getFilteredRows());
    });
    document.querySelectorAll("[data-sort]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.sort === button.dataset.sort) {
          state.dir = state.dir === "asc" ? "desc" : "asc";
        } else {
          state.sort = button.dataset.sort;
          state.dir = "asc";
        }
        state.page = 1;
        syncUrl();
        renderTable(getFocusedRows());
      });
    });
    elements.previousPage.addEventListener("click", () => {
      state.page = Math.max(1, state.page - 1);
      syncUrl();
      renderTable(getFocusedRows());
    });
    elements.nextPage.addEventListener("click", () => {
      state.page += 1;
      syncUrl();
      renderTable(getFocusedRows());
    });
    elements.exportTable.addEventListener("click", () => {
      Site.downloadCSV(
        "title-atlas-filtered-corpus.csv",
        sortRows(getFocusedRows()).map((row) => ({
          ...row,
          mediumLabel: Site.mediumLabel(row.medium),
          categoryLabel: Site.categoryLabel(row.category),
          checkedLabel: row.checked ? Site.t("table.yes") : Site.t("table.no")
        })),
        [
          { key: "id", label: Site.t("table.id") },
          { key: "source", label: Site.t("table.source") },
          { key: "target", label: Site.t("table.target") },
          { key: "mediumLabel", label: Site.t("table.medium") },
          { key: "categoryLabel", label: Site.t("table.category") },
          { key: "wordCount", label: Site.t("table.length") },
          { key: "checkedLabel", label: Site.t("table.checked") }
        ]
      );
    });
    document.addEventListener("languagechange", () => {
      readControls();
      renderAll();
    });
    let resizeTimer;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const rows = getFilteredRows();
        renderSankey(rows);
        renderTreemap(rows);
      }, 120);
    });
  }

  async function init() {
    initElements();
    initState();
    readControls();
    try {
      corpus = await Site.loadJSON("data/web/corpus.json");
      bindEvents();
      renderAll();
    } catch (error) {
      console.error(error);
      Site.showError(elements.sankeyChart);
    }
  }

  if (window.Site?.manifest) {
    init();
  } else {
    document.addEventListener("site:ready", init, { once: true });
  }
})();
