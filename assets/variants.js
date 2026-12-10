(() => {
  "use strict";

  let data = null;
  let selectedId = "";

  function getSelectedId() {
    const fromUrl = new URLSearchParams(window.location.search).get("variant");
    if (data.groups.some((group) => group.id === fromUrl)) return fromUrl;
    return data.groups[0]?.id || "";
  }

  function syncVariantUrl() {
    const params = new URLSearchParams(window.location.search);
    params.set("variant", selectedId);
    if (Site.language === "zh-Hant") params.set("lang", "zh-Hant");
    const next = `${window.location.pathname}?${params.toString()}${
      window.location.hash
    }`;
    window.history.replaceState({}, "", next);
  }

  function categoryColor(code) {
    return getComputedStyle(document.documentElement)
      .getPropertyValue(`--cat-${code}`)
      .trim();
  }

  function fillSelect() {
    const select = document.getElementById("variantSelect");
    const previous = selectedId;
    select.replaceChildren();
    data.groups.forEach((group) => {
      const option = document.createElement("option");
      option.value = group.id;
      option.textContent = group.source;
      select.appendChild(option);
    });
    selectedId = data.groups.some((group) => group.id === previous)
      ? previous
      : data.groups[0]?.id;
    select.value = selectedId;
  }

  function renderVariantMap(group) {
    const container = document.getElementById("variantMap");
    const width = Math.max(container.clientWidth, 320);
    const rowHeight = 90;
    const height = 126 + group.variants.length * rowHeight;
    const svg = Site.svg("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": Site.t("variants.mapCaption")
    });
    const sourceWidth = Math.min(width - 40, 420);
    const sourceX = (width - sourceWidth) / 2;
    const sourceY = 10;
    const sourceHeight = 68;
    const sourceGroup = Site.svg("g");
    const sourceRect = Site.svg("rect", {
      x: sourceX,
      y: sourceY,
      width: sourceWidth,
      height: sourceHeight,
      rx: 12,
      fill: "var(--forest)"
    });
    sourceGroup.appendChild(sourceRect);
    sourceGroup.appendChild(
      Site.svgText(
        {
          x: width / 2,
          y: sourceY + 28,
          "text-anchor": "middle",
          class: "svg-node-title",
          "font-size": "13",
          fill: "var(--surface-strong)"
        },
        group.source
      )
    );
    sourceGroup.appendChild(
      Site.svgText(
        {
          x: width / 2,
          y: sourceY + 49,
          "text-anchor": "middle",
          class: "svg-node-meta",
          fill: "var(--surface-strong)"
        },
        `${group.variants.length} ${Site.t("nav.variants").toLocaleLowerCase()}`
      )
    );
    svg.appendChild(sourceGroup);

    group.variants.forEach((variant, index) => {
      const y = 126 + index * rowHeight;
      const nodeWidth = Math.min(width - 40, 520);
      const x = (width - nodeWidth) / 2;
      const sourceBottom = sourceY + sourceHeight;
      const connectorX = width / 2;
      const connector = Site.svg("path", {
        d: `M ${connectorX} ${sourceBottom} C ${connectorX} ${
          sourceBottom + 18
        }, ${connectorX} ${y - 20}, ${connectorX} ${y}`,
        fill: "none",
        stroke: categoryColor(variant.category),
        "stroke-width": "2",
        "stroke-opacity": "0.72",
        "pointer-events": "none"
      });
      svg.appendChild(connector);

      const nodeGroup = Site.svg("g");
      const rect = Site.svg("rect", {
        x,
        y,
        width: nodeWidth,
        height: 66,
        rx: 11,
        fill: categoryColor(variant.category),
        "fill-opacity": "0.13",
        stroke: categoryColor(variant.category),
        "stroke-opacity": "0.42"
      });
      nodeGroup.appendChild(rect);
      nodeGroup.appendChild(
        Site.svgText(
          {
            x: x + 18,
            y: y + 27,
            class: "svg-node-title",
            "font-size": "17"
          },
          variant.target
        )
      );
      nodeGroup.appendChild(
        Site.svgText(
          {
            x: x + 18,
            y: y + 49,
            class: "svg-muted svg-node-meta"
          },
          Site.categoryLabel(variant.category)
        )
      );
      nodeGroup.appendChild(
        Site.svgText(
          {
            x: x + nodeWidth - 18,
            y: y + 41,
            "text-anchor": "end",
            class: "svg-muted svg-node-meta"
          },
          "?"
        )
      );
      const title = Site.svg("title");
      title.textContent = `${variant.target} · ${Site.categoryLabel(
        variant.category
      )} · ${Site.t("variants.region")}`;
      nodeGroup.appendChild(title);
      const anchor = Site.svg("a", {
        href: Site.searchHref(variant.target),
        "aria-label": `${variant.target}. ${Site.t("variants.searchHint")}`
      });
      anchor.appendChild(nodeGroup);
      svg.appendChild(anchor);
    });
    container.replaceChildren(svg);
  }

  function renderVariantList(group) {
    const list = document.getElementById("variantList");
    list.replaceChildren();
    group.variants.forEach((variant) => {
      const item = document.createElement("article");
      item.className = "variant-item";
      const heading = document.createElement("div");
      const link = document.createElement("a");
      link.href = Site.searchHref(variant.target);
      link.style.textDecoration = "none";
      const target = document.createElement("strong");
      target.textContent = variant.target;
      link.appendChild(target);
      heading.appendChild(link);
      const meta = document.createElement("div");
      meta.className = "variant-meta";
      const category = document.createElement("span");
      category.className = "badge";
      category.style.setProperty(
        "--category-color",
        `var(--cat-${variant.category})`
      );
      category.textContent = Site.categoryLabel(variant.category);
      const region = document.createElement("span");
      region.className = "badge neutral";
      region.textContent = Site.t("common.regionUnverified");
      meta.append(category, region);
      heading.appendChild(meta);

      const body = document.createElement("div");
      const meaning = document.createElement("p");
      meaning.textContent =
        Site.language === "zh-Hant" ? variant.meaningZh : variant.meaningEn;
      const ids = document.createElement("p");
      ids.className = "chart-caption";
      ids.textContent = `${Site.t("table.id")}: ${variant.entryIds.join(", ")}`;
      body.append(meaning, ids);
      item.append(heading, body);
      list.appendChild(item);
    });
  }

  function renderCurrentGroup() {
    const group = data.groups.find((candidate) => candidate.id === selectedId);
    if (!group) return;
    document.getElementById("variantSource").textContent = group.source;
    document.getElementById("variantNote").textContent =
      Site.language === "zh-Hant" ? group.noteZh : group.noteEn;
    renderVariantMap(group);
    renderVariantList(group);
  }

  async function init() {
    try {
      data = await Site.loadJSON("data/web/variants.json");
      selectedId = getSelectedId();
      fillSelect();
      renderCurrentGroup();
      syncVariantUrl();
      document
        .getElementById("variantSelect")
        .addEventListener("change", (event) => {
          selectedId = event.target.value;
          syncVariantUrl();
          renderCurrentGroup();
        });
      document.addEventListener("languagechange", () => {
        fillSelect();
        document.getElementById("variantSelect").value = selectedId;
        renderCurrentGroup();
        syncVariantUrl();
      });
      let timer;
      window.addEventListener("resize", () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(renderCurrentGroup, 120);
      });
    } catch (error) {
      console.error(error);
      Site.showError(document.getElementById("variantMap"));
    }
  }

  if (window.Site?.manifest) {
    init();
  } else {
    document.addEventListener("site:ready", init, { once: true });
  }
})();
