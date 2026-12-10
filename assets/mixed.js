(() => {
  "use strict";

  const SUBTYPE_ORDER = [
    "proper_name_literal",
    "retained_english_literal",
    "literal_transcreation"
  ];
  const SUBTYPE_COLORS = {
    proper_name_literal: "var(--forest)",
    retained_english_literal: "var(--orange)",
    literal_transcreation: "var(--pink)"
  };
  let data = null;
  let query = "";

  function subtypeLabel(code) {
    return data.subtypes[code]?.[Site.language === "zh-Hant" ? "zh" : "en"] ?? code;
  }

  function subtypeDefinition(code) {
    return (
      data.subtypes[code]?.[
        Site.language === "zh-Hant" ? "definition_zh" : "definition_en"
      ] ?? ""
    );
  }

  function syncMixedUrl() {
    const params = new URLSearchParams(window.location.search);
    if (query) params.set("mixedq", query);
    else params.delete("mixedq");
    if (Site.language === "zh-Hant") params.set("lang", "zh-Hant");
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}${
      window.location.hash
    }`;
    window.history.replaceState({}, "", next);
  }

  function stat(label, value, color = "var(--forest)") {
    const item = document.createElement("div");
    item.className = "stat";
    item.style.setProperty("--category-color", color);
    const key = document.createElement("span");
    key.textContent = label;
    const output = document.createElement("strong");
    output.textContent = value;
    item.append(key, output);
    return item;
  }

  function renderStats() {
    const summary = data.summary;
    const container = document.getElementById("mixedStats");
    container.replaceChildren(
      stat(Site.t("mixed.statRows"), summary.rows, "var(--forest)"),
      stat(
        Site.t("mixed.statUnique"),
        summary.uniqueSourceTitles,
        "var(--orange)"
      ),
      stat(
        Site.t("mixed.statChecked"),
        summary.humanChecked,
        "var(--purple)"
      ),
      stat(
        Site.t("mixed.statWords"),
        summary.meanEnglishWords.toFixed(2),
        "var(--pink)"
      ),
      stat(
        Site.t("mixed.statChars"),
        summary.meanChineseCharacters.toFixed(2),
        "var(--slate)"
      )
    );
  }

  function renderSubtypeChart() {
    const container = document.getElementById("mixedSubtypeChart");
    container.replaceChildren();
    const total = data.summary.rows;
    SUBTYPE_ORDER.forEach((subtype) => {
      const count = data.summary.subtypes[subtype];
      const row = document.createElement("div");
      row.className = "bar-row";
      const label = document.createElement("label");
      label.textContent = subtypeLabel(subtype);
      const track = document.createElement("div");
      track.className = "bar-track";
      const fill = document.createElement("div");
      fill.className = "bar-fill";
      fill.style.setProperty("--category-color", SUBTYPE_COLORS[subtype]);
      fill.style.width = `${(count / total) * 100}%`;
      const title = document.createElement("span");
      title.className = "sr-only";
      title.textContent = `${subtypeLabel(subtype)}: ${count} / ${total}`;
      track.appendChild(fill);
      track.appendChild(title);
      const value = document.createElement("div");
      value.className = "bar-value";
      value.textContent = `${count} · ${Site.formatPercent((count / total) * 100, 0)}`;
      row.append(label, track, value);
      container.appendChild(row);
    });
    const note = document.createElement("p");
    note.className = "chart-caption";
    note.textContent = SUBTYPE_ORDER.map(
      (subtype) => `${subtypeLabel(subtype)}: ${subtypeDefinition(subtype)}`
    ).join(" ");
    container.appendChild(note);
  }

  function renderMediumChart() {
    const container = document.getElementById("mixedMediumChart");
    container.replaceChildren();
    ["book", "film", "television"].forEach((medium) => {
      const mediumTotal = data.summary.medium[medium] || 0;
      const row = document.createElement("div");
      row.className = "bar-row";
      const label = document.createElement("label");
      label.textContent = `${Site.mediumLabel(medium)} (n=${mediumTotal})`;
      const track = document.createElement("div");
      track.className = "bar-track";
      track.style.display = "flex";
      SUBTYPE_ORDER.forEach((subtype) => {
        const count = data.summary.subtypeByMedium[subtype][medium] || 0;
        if (!count) return;
        const segment = document.createElement("div");
        segment.className = "bar-fill";
        segment.style.setProperty("--category-color", SUBTYPE_COLORS[subtype]);
        segment.style.width = `${(count / mediumTotal) * 100}%`;
        segment.style.borderRadius = "0";
        segment.title = `${subtypeLabel(subtype)}: ${count}`;
        segment.setAttribute("aria-label", segment.title);
        track.appendChild(segment);
      });
      const value = document.createElement("div");
      value.className = "bar-value";
      value.textContent = String(mediumTotal);
      row.append(label, track, value);
      container.appendChild(row);
    });
    const legend = document.createElement("div");
    legend.className = "legend";
    SUBTYPE_ORDER.forEach((subtype) => {
      const item = document.createElement("span");
      item.className = "legend-item";
      const swatch = document.createElement("span");
      swatch.className = "legend-swatch";
      swatch.style.setProperty("--category-color", SUBTYPE_COLORS[subtype]);
      const label = document.createElement("span");
      label.textContent = subtypeLabel(subtype);
      item.append(swatch, label);
      legend.appendChild(item);
    });
    container.appendChild(legend);
  }

  function filteredRows() {
    const normalized = query.toLocaleLowerCase();
    if (!normalized) return data.rows;
    return data.rows.filter((row) =>
      [
        row.id,
        row.source,
        row.target,
        subtypeLabel(row.mixedSubtype),
        row.mixedNoteEn,
        row.mixedNoteZh
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalized)
    );
  }

  function renderTable() {
    const body = document.getElementById("mixedTableBody");
    body.replaceChildren();
    const rows = filteredRows();
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 6;
      td.textContent = Site.t("common.empty");
      tr.appendChild(td);
      body.appendChild(tr);
      return;
    }
    rows.forEach((record) => {
      const tr = document.createElement("tr");
      const id = document.createElement("td");
      id.className = "id-cell";
      id.textContent = record.id;
      const source = document.createElement("td");
      const sourceLink = document.createElement("a");
      sourceLink.href = Site.searchHref(record.source);
      sourceLink.textContent = record.source;
      source.appendChild(sourceLink);
      const target = document.createElement("td");
      target.className = "target-cell";
      const targetLink = document.createElement("a");
      targetLink.href = Site.searchHref(record.target);
      targetLink.textContent = record.target;
      target.appendChild(targetLink);
      const medium = document.createElement("td");
      medium.textContent = Site.mediumLabel(record.medium);
      const subtype = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.style.setProperty(
        "--category-color",
        SUBTYPE_COLORS[record.mixedSubtype]
      );
      badge.textContent = subtypeLabel(record.mixedSubtype);
      subtype.appendChild(badge);
      const note = document.createElement("td");
      note.textContent =
        Site.language === "zh-Hant" ? record.mixedNoteZh : record.mixedNoteEn;
      tr.append(id, source, target, medium, subtype, note);
      body.appendChild(tr);
    });
  }

  function renderAll() {
    renderStats();
    renderSubtypeChart();
    renderMediumChart();
    renderTable();
  }

  async function init() {
    try {
      data = await Site.loadJSON("data/web/mixed_translation.json");
      query =
        new URLSearchParams(window.location.search).get("mixedq")?.trim() || "";
      const input = document.getElementById("mixedSearch");
      input.value = query;
      let timer;
      input.addEventListener("input", () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          query = input.value.trim();
          syncMixedUrl();
          renderTable();
        }, 120);
      });
      renderAll();
      syncMixedUrl();
      document.addEventListener("languagechange", () => {
        renderAll();
        syncMixedUrl();
      });
    } catch (error) {
      console.error(error);
      ["mixedSubtypeChart", "mixedMediumChart"].forEach((id) => {
        Site.showError(document.getElementById(id));
      });
    }
  }

  if (window.Site?.manifest) {
    init();
  } else {
    document.addEventListener("site:ready", init, { once: true });
  }
})();
