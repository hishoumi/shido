import { createArt } from "./art.js";

const STORAGE_KEY = "shido_start_v1";
const LEGACY_KEY = "komorebi_torii_start_v1";
const PIECE = "sea-torii-sunset";

const DEFAULT_TITLE = "[ 始 動 : s h i d o ]";
const LEGACY_TITLES = ["木漏れ日"];

const ENGINES = {
  google: { name: "Google", url: "https://www.google.com/search?q=" },
  duckduckgo: { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  github: { name: "GitHub", url: "https://github.com/search?q=" },
  kagi: { name: "Kagi", url: "https://kagi.com/search?q=" },
  youtube: { name: "YouTube", url: "https://www.youtube.com/results?search_query=" },
};

const FONTS = ["default", "space-mono", "courier-prime", "geist-mono", "pixelify-sans", "jetbrains-mono", "fira-code", "dm-mono", "vt323", "red-hat-mono"];

const JP_DAYS = ["日", "月", "火", "水", "木", "金", "土"];

const DEFAULT_STATE = {
  title: DEFAULT_TITLE,
  subtitle: "",
  engine: "google",
  font: "default",
  align: "left",
  layout: "horizontal",
  clock24: true,
  showSeconds: false,
  showBadges: false,
  animateArt: true,
  showArt: true,
  groups: [
    {
      name: "work",
      links: [
        { label: "GitHub", url: "https://github.com" },
        { label: "Notion", url: "https://www.notion.so" },
        { label: "Linear", url: "https://linear.app" },
        { label: "Figma", url: "https://www.figma.com" },
      ],
    },
    {
      name: "tools",
      links: [
        { label: "ChatGPT", url: "https://chatgpt.com" },
        { label: "Claude", url: "https://claude.ai" },
        { label: "MDN", url: "https://developer.mozilla.org" },
        { label: "Localhost", url: "http://localhost:3000" },
      ],
    },
    {
      name: "media",
      links: [
        { label: "YouTube", url: "https://www.youtube.com" },
        { label: "AniList", url: "https://anilist.co" },
        { label: "Reddit", url: "https://www.reddit.com" },
        { label: "Spotify", url: "https://open.spotify.com" },
      ],
    },
  ],
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function normalizeUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

function sanitizeState(raw) {
  const base = cloneDefaults();
  if (!raw || typeof raw !== "object") return base;

  const groups = Array.isArray(raw.groups)
    ? raw.groups
        .filter((g) => g && typeof g.name === "string" && g.name.trim())
        .map((g) => ({
          name: g.name.trim().slice(0, 18),
          links: Array.isArray(g.links)
            ? g.links
                .filter((l) => l && typeof l.label === "string" && l.label.trim())
                .map((l) => ({ label: l.label.trim().slice(0, 24), url: normalizeUrl(l.url) }))
                .filter((l) => l.url)
            : [],
        }))
        .filter((g) => g.links.length > 0)
    : base.groups;

  return {
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim().slice(0, 24) : base.title,
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle.trim().slice(0, 48) : "",
    engine: raw.engine in ENGINES ? raw.engine : base.engine,
    font: FONTS.includes(raw.font) ? raw.font : "default",
    align: raw.align === "center" ? "center" : "left",
    layout: raw.layout === "vertical" ? "vertical" : "horizontal",
    clock24: typeof raw.clock24 === "boolean" ? raw.clock24 : base.clock24,
    showSeconds: Boolean(raw.showSeconds),
    showBadges: Boolean(raw.showBadges),
    animateArt: typeof raw.animateArt === "boolean" ? raw.animateArt : base.animateArt,
    showArt: typeof raw.showArt === "boolean" ? raw.showArt : base.showArt,
    groups,
  };
}

function loadState() {
  try {
    let stored = localStorage.getItem(STORAGE_KEY);
    let migrated = false;
    if (!stored) {
      stored = localStorage.getItem(LEGACY_KEY);
      migrated = Boolean(stored);
    }
    if (!stored) return cloneDefaults();
    const next = sanitizeState(JSON.parse(stored));
    // Anyone coming from the old build gets the new heading; custom headings are kept.
    if (migrated && LEGACY_TITLES.includes(next.title)) next.title = DEFAULT_TITLE;
    return next;
  } catch {
    return cloneDefaults();
  }
}

// Writes are debounced (typing in a settings field used to hit localStorage on every key)
// and flushed when the tab is hidden or closed, so nothing is lost.
let saveTimer = 0;

function writeState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private browsing restriction; state remains live in memory.
  }
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = 0;
    writeState();
  }, 200);
}

function flushState() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = 0;
  writeState();
}

let state = loadState();
let pendingReset = false;

const els = {
  body: document.body,
  asciiStage: document.getElementById("ascii-stage"),
  toriiArt: document.getElementById("torii-art"),
  motionToggle: document.getElementById("motion-toggle"),
  settingsOpen: document.getElementById("settings-open"),
  settingsDialog: document.getElementById("settings-dialog"),
  settingsClose: document.getElementById("settings-close"),
  pageTitle: document.getElementById("page-title"),
  pageSubtitle: document.getElementById("page-subtitle"),
  clockTime: document.getElementById("clock-time"),
  clockDate: document.getElementById("clock-date"),
  searchForm: document.getElementById("search-form"),
  searchEngine: document.getElementById("search-engine"),
  searchInput: document.getElementById("search-input"),
  searchError: document.getElementById("search-error"),
  dialContainer: document.getElementById("dial-container"),
  dialEmpty: document.getElementById("dial-empty"),
  emptyAddBtn: document.getElementById("empty-add-btn"),
  emptyRestoreBtn: document.getElementById("empty-restore-btn"),
  optTitle: document.getElementById("opt-title"),
  optSubtitle: document.getElementById("opt-subtitle"),
  optEngine: document.getElementById("opt-engine"),
  optFont: document.getElementById("opt-font"),
  opt24h: document.getElementById("opt-24h"),
  optSeconds: document.getElementById("opt-seconds"),
  optFavicons: document.getElementById("opt-favicons"),
  optAnimate: document.getElementById("opt-animate"),
  optArt: document.getElementById("opt-art"),
  addLinkForm: document.getElementById("add-link-form"),
  newGroup: document.getElementById("new-group"),
  newLabel: document.getElementById("new-label"),
  newUrl: document.getElementById("new-url"),
  existingGroups: document.getElementById("existing-groups"),
  linkFormError: document.getElementById("link-form-error"),
  manageLinksList: document.getElementById("manage-links-list"),
  exportBtn: document.getElementById("export-btn"),
  importFile: document.getElementById("import-file"),
  resetBtn: document.getElementById("reset-btn"),
  resetCancelBtn: document.getElementById("reset-cancel-btn"),
  settingsStatus: document.getElementById("settings-status"),
};

function setStatus(message, tone = "info") {
  els.settingsStatus.textContent = message;
  els.settingsStatus.dataset.tone = tone;
}

/* ---------------------------------- Clock ---------------------------------- */

let shownTime = "";
let shownDate = "";
let clockTimer = 0;

function updateClock() {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");
  let suffix = "";
  if (!state.clock24) {
    suffix = hours >= 12 ? " PM" : " AM";
    hours = hours % 12 || 12;
  }
  const hh = state.clock24 ? String(hours).padStart(2, "0") : String(hours);
  const timeText = state.showSeconds ? `${hh}:${minutes}:${seconds}${suffix}` : `${hh}:${minutes}${suffix}`;

  // Only touch the DOM when the text actually changed.
  if (timeText !== shownTime) {
    shownTime = timeText;
    els.clockTime.textContent = timeText;
    els.clockTime.dateTime = now.toISOString();
  }

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const dateText = `${year}.${month}.${day} (${JP_DAYS[now.getDay()]})`;
  if (dateText !== shownDate) {
    shownDate = dateText;
    els.clockDate.textContent = dateText;
  }
}

// Tick once a minute (once a second only when seconds are shown), aligned to the boundary.
function scheduleClock() {
  clearTimeout(clockTimer);
  const interval = state.showSeconds ? 1000 : 60000;
  clockTimer = setTimeout(() => {
    updateClock();
    scheduleClock();
  }, interval - (Date.now() % interval) + 15);
}

/* ---------------------------------- Backdrop ---------------------------------- */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let art = null;
let artLoading = null;

// Same framing as before: wide enough that the gate and orb fill the scene on desktop,
// and a larger crop on tablets and phones where the art becomes a band above the console.
function artWidth() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return vw <= 960 ? Math.max(vw * 1.95, 560) : Math.max(vw * 1.04, vh * (16 / 9) * 1.04);
}

function ensureArt() {
  if (art) return Promise.resolve(art);
  if (!artLoading) {
    artLoading = createArt({
      canvas: els.toriiArt,
      piece: PIECE,
      fps: 12,
      width: artWidth(),
      dpr: window.devicePixelRatio || 1,
    })
      .then((a) => {
        art = a;
        return a;
      })
      .catch(() => {
        artLoading = null;
        return null;
      });
  }
  return artLoading;
}

async function startArt() {
  if (!state.showArt) {
    els.asciiStage.dataset.state = "off";
    syncArtPlayback();
    return;
  }
  if (!art) els.asciiStage.dataset.state = "loading";
  const a = await ensureArt();
  if (!a || !state.showArt) return;
  els.asciiStage.dataset.state = "ready";
  syncArtPlayback();
}

// The loop only runs when it can be seen: art on, animation on, no reduced-motion preference,
// settings closed (the drawer covers the page) and the tab visible.
function syncArtPlayback() {
  const paused = !state.animateArt || reduceMotion.matches;
  els.motionToggle.hidden = !state.showArt;
  els.motionToggle.setAttribute("aria-pressed", String(paused));
  els.motionToggle.textContent = paused ? "play" : "pause";
  els.optAnimate.checked = state.animateArt;
  els.optArt.checked = state.showArt;

  if (!art) return;
  const run = state.showArt && !paused && !els.settingsDialog.open && !document.hidden;
  if (run) art.play();
  else art.pause();
}

/* ---------------------------------- Rendering ---------------------------------- */

function renderHeaderAndLayout() {
  els.body.dataset.align = state.align;
  els.body.dataset.layout = state.layout;
  if (state.font === "default") delete document.documentElement.dataset.font;
  else document.documentElement.dataset.font = state.font;

  els.pageTitle.textContent = state.title;
  // The spaced-out heading would be read letter by letter; give screen readers the real words.
  if (state.title === DEFAULT_TITLE) els.pageTitle.setAttribute("aria-label", "始動 shido");
  else els.pageTitle.removeAttribute("aria-label");
  document.title = state.title;

  if (state.subtitle) {
    els.pageSubtitle.textContent = state.subtitle;
    els.pageSubtitle.hidden = false;
  } else {
    els.pageSubtitle.textContent = "";
    els.pageSubtitle.hidden = true;
  }

  els.searchEngine.value = state.engine;
  els.searchInput.placeholder = `Search ${ENGINES[state.engine].name}...`;
}

function renderDial() {
  els.dialContainer.textContent = "";
  const hasLinks = state.groups.some((g) => g.links.length > 0);
  els.dialEmpty.hidden = hasLinks;
  els.dialContainer.hidden = !hasLinks;
  if (!hasLinks) return;

  const frag = document.createDocumentFragment();
  for (const group of state.groups) {
    const row = document.createElement("div");
    row.className = "dial-row";

    const head = document.createElement("div");
    head.className = "dial-group-head";

    const cat = document.createElement("p");
    cat.className = "dial-category";
    cat.textContent = group.name;

    const arrow = document.createElement("span");
    arrow.className = "dial-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "»";

    head.append(cat, arrow);

    const ul = document.createElement("ul");
    ul.className = "dial-links";

    for (const link of group.links) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "dial-link";
      a.href = link.url;
      a.rel = "noopener noreferrer";

      if (state.showBadges) {
        const badge = document.createElement("span");
        badge.className = "dial-link-badge";
        badge.setAttribute("aria-hidden", "true");
        badge.textContent = link.label.slice(0, 1).toUpperCase();
        a.appendChild(badge);
      }

      const span = document.createElement("span");
      span.className = "dial-link-label";
      span.textContent = link.label;
      a.appendChild(span);

      li.appendChild(a);
      ul.appendChild(li);
    }

    row.append(head, ul);
    frag.appendChild(row);
  }
  els.dialContainer.appendChild(frag);
}

function renderSettingsControls() {
  els.optTitle.value = state.title;
  els.optSubtitle.value = state.subtitle;
  els.optEngine.value = state.engine;
  els.optFont.value = state.font;
  els.opt24h.checked = state.clock24;
  els.optSeconds.checked = state.showSeconds;
  els.optFavicons.checked = state.showBadges;
  els.optAnimate.checked = state.animateArt;
  els.optArt.checked = state.showArt;

  for (const radio of document.querySelectorAll('input[name="opt-align"]')) {
    radio.checked = radio.value === state.align;
  }
  for (const radio of document.querySelectorAll('input[name="opt-layout"]')) {
    radio.checked = radio.value === state.layout;
  }

  els.existingGroups.textContent = "";
  for (const group of state.groups) {
    const opt = document.createElement("option");
    opt.value = group.name;
    els.existingGroups.appendChild(opt);
  }

  renderManageLinks();
}

function renderManageLinks() {
  els.manageLinksList.textContent = "";
  if (state.groups.length === 0) {
    const p = document.createElement("p");
    p.className = "status-msg";
    p.textContent = "No links saved. Use Add link above or restore defaults.";
    els.manageLinksList.appendChild(p);
    return;
  }

  state.groups.forEach((group, gIdx) => {
    const wrap = document.createElement("div");
    wrap.className = "manage-group";

    const header = document.createElement("div");
    header.className = "manage-group-header";

    const nameEl = document.createElement("p");
    nameEl.className = "manage-group-name";
    nameEl.textContent = `${group.name} (${group.links.length})`;
    header.appendChild(nameEl);
    wrap.appendChild(header);

    group.links.forEach((link, lIdx) => {
      const row = document.createElement("div");
      row.className = "manage-item";

      const info = document.createElement("div");
      info.className = "manage-item-info";
      const lbl = document.createElement("span");
      lbl.className = "manage-item-label";
      lbl.textContent = link.label;
      const url = document.createElement("span");
      url.className = "manage-item-url";
      url.textContent = link.url;
      info.append(lbl, url);

      const actions = document.createElement("div");
      actions.className = "manage-item-actions";

      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "manage-btn";
      upBtn.textContent = "↑";
      upBtn.setAttribute("aria-label", `Move ${link.label} up`);
      upBtn.disabled = lIdx === 0;
      upBtn.addEventListener("click", () => moveLink(gIdx, lIdx, -1));

      const downBtn = document.createElement("button");
      downBtn.type = "button";
      downBtn.className = "manage-btn";
      downBtn.textContent = "↓";
      downBtn.setAttribute("aria-label", `Move ${link.label} down`);
      downBtn.disabled = lIdx === group.links.length - 1;
      downBtn.addEventListener("click", () => moveLink(gIdx, lIdx, 1));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "manage-btn manage-btn-remove";
      delBtn.textContent = "Del";
      delBtn.setAttribute("aria-label", `Remove ${link.label}`);
      delBtn.addEventListener("click", () => removeLink(gIdx, lIdx));

      actions.append(upBtn, downBtn, delBtn);
      row.append(info, actions);
      wrap.appendChild(row);
    });

    els.manageLinksList.appendChild(wrap);
  });
}

function moveLink(gIdx, lIdx, delta) {
  const links = state.groups[gIdx]?.links;
  if (!links) return;
  const next = lIdx + delta;
  if (next < 0 || next >= links.length) return;
  [links[lIdx], links[next]] = [links[next], links[lIdx]];
  commitAndRender("Order updated.");
}

function removeLink(gIdx, lIdx) {
  const group = state.groups[gIdx];
  if (!group) return;
  const removed = group.links.splice(lIdx, 1)[0];
  if (group.links.length === 0) state.groups.splice(gIdx, 1);
  commitAndRender(`Removed ${removed.label}.`);
}

// Full refresh after a structural change. The settings panel is only rebuilt when it is open.
function commitAndRender(statusText = "") {
  persist();
  renderHeaderAndLayout();
  renderDial();
  if (els.settingsDialog.open) renderSettingsControls();
  updateClock();
  scheduleClock();
  startArt();
  if (statusText) setStatus(statusText);
}

function openSettings(focusTarget = null) {
  pendingReset = false;
  els.resetBtn.textContent = "Reset defaults";
  els.resetCancelBtn.hidden = true;
  setStatus("");
  renderSettingsControls();
  if (!els.settingsDialog.open) {
    els.settingsDialog.showModal();
  }
  syncArtPlayback();
  if (focusTarget) {
    focusTarget.focus();
  }
}

function closeSettings() {
  if (els.settingsDialog.open) {
    els.settingsDialog.close();
  }
}

/* ---------------------------------- Events ---------------------------------- */

function bindEvents() {
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (art) art.resize(artWidth(), window.devicePixelRatio || 1);
    }, 150);
  });

  window.addEventListener("pagehide", flushState);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      flushState();
    } else {
      updateClock();
      scheduleClock();
    }
    syncArtPlayback();
  });
  reduceMotion.addEventListener("change", syncArtPlayback);

  els.motionToggle.addEventListener("click", () => {
    state.animateArt = !state.animateArt;
    persist();
    syncArtPlayback();
  });

  els.settingsOpen.addEventListener("click", () => openSettings());
  els.settingsClose.addEventListener("click", closeSettings);

  els.settingsDialog.addEventListener("click", (e) => {
    if (e.target === els.settingsDialog) closeSettings();
  });

  els.settingsDialog.addEventListener("close", () => {
    syncArtPlayback();
    els.settingsOpen.focus();
  });

  els.searchEngine.addEventListener("change", () => {
    state.engine = els.searchEngine.value in ENGINES ? els.searchEngine.value : "google";
    persist();
    renderHeaderAndLayout();
  });

  els.searchInput.addEventListener("input", () => {
    if (!els.searchError.hidden) {
      els.searchError.hidden = true;
      els.searchError.textContent = "";
      els.searchInput.removeAttribute("aria-invalid");
    }
  });

  els.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = els.searchInput.value.trim();
    if (!q) {
      els.searchError.textContent = "Enter a search term before searching.";
      els.searchError.hidden = false;
      els.searchInput.setAttribute("aria-invalid", "true");
      els.searchInput.focus();
      return;
    }
    const engine = ENGINES[state.engine] || ENGINES.google;
    window.location.assign(engine.url + encodeURIComponent(q));
  });

  els.emptyAddBtn.addEventListener("click", () => openSettings(els.newGroup));
  els.emptyRestoreBtn.addEventListener("click", () => {
    state = cloneDefaults();
    commitAndRender("Default workspace links restored.");
  });

  els.optTitle.addEventListener("input", () => {
    state.title = els.optTitle.value.trim() || DEFAULT_STATE.title;
    persist();
    renderHeaderAndLayout();
  });

  els.optSubtitle.addEventListener("input", () => {
    state.subtitle = els.optSubtitle.value.trim();
    persist();
    renderHeaderAndLayout();
  });

  els.optFont.addEventListener("change", () => {
    state.font = FONTS.includes(els.optFont.value) ? els.optFont.value : "default";
    persist();
    renderHeaderAndLayout();
  });

  els.optEngine.addEventListener("change", () => {
    state.engine = els.optEngine.value in ENGINES ? els.optEngine.value : "google";
    persist();
    renderHeaderAndLayout();
  });

  for (const radio of document.querySelectorAll('input[name="opt-align"]')) {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        state.align = radio.value === "center" ? "center" : "left";
        persist();
        renderHeaderAndLayout();
      }
    });
  }

  for (const radio of document.querySelectorAll('input[name="opt-layout"]')) {
    radio.addEventListener("change", () => {
      if (radio.checked) {
        state.layout = radio.value === "vertical" ? "vertical" : "horizontal";
        persist();
        renderHeaderAndLayout();
      }
    });
  }

  els.opt24h.addEventListener("change", () => {
    state.clock24 = els.opt24h.checked;
    persist();
    updateClock();
  });

  els.optSeconds.addEventListener("change", () => {
    state.showSeconds = els.optSeconds.checked;
    persist();
    updateClock();
    scheduleClock();
  });

  els.optFavicons.addEventListener("change", () => {
    state.showBadges = els.optFavicons.checked;
    persist();
    renderDial();
  });

  els.optAnimate.addEventListener("change", () => {
    state.animateArt = els.optAnimate.checked;
    persist();
    syncArtPlayback();
  });

  els.optArt.addEventListener("change", () => {
    state.showArt = els.optArt.checked;
    persist();
    startArt();
  });

  els.addLinkForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const groupName = els.newGroup.value.trim().slice(0, 18);
    const label = els.newLabel.value.trim().slice(0, 24);
    const url = normalizeUrl(els.newUrl.value);

    if (!groupName || !label || !url) {
      els.linkFormError.textContent = !groupName
        ? "Enter a group name."
        : !label
        ? "Enter a link label."
        : "Enter a valid http or https URL.";
      els.linkFormError.hidden = false;
      (!groupName ? els.newGroup : !label ? els.newLabel : els.newUrl).focus();
      return;
    }

    els.linkFormError.hidden = true;
    els.linkFormError.textContent = "";

    let group = state.groups.find((g) => g.name.toLowerCase() === groupName.toLowerCase());
    if (!group) {
      group = { name: groupName, links: [] };
      state.groups.push(group);
    }
    group.links.push({ label, url });

    els.newLabel.value = "";
    els.newUrl.value = "";
    commitAndRender(`Added ${label} to ${group.name}.`);
  });

  els.exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = "shido-start-config.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
    setStatus("Configuration exported.");
  });

  els.importFile.addEventListener("change", async () => {
    const file = els.importFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.groups)) {
        throw new Error("Invalid configuration structure.");
      }
      state = sanitizeState(parsed);
      commitAndRender("Configuration imported.");
    } catch {
      setStatus("Could not import JSON. Select a valid exported config file.", "error");
    } finally {
      els.importFile.value = "";
    }
  });

  els.resetBtn.addEventListener("click", () => {
    if (!pendingReset) {
      pendingReset = true;
      els.resetBtn.textContent = "Confirm reset";
      els.resetCancelBtn.hidden = false;
      setStatus("Click Confirm reset to restore all default settings and links.");
      return;
    }
    pendingReset = false;
    els.resetBtn.textContent = "Reset defaults";
    els.resetCancelBtn.hidden = true;
    state = cloneDefaults();
    commitAndRender("Defaults restored.");
  });

  els.resetCancelBtn.addEventListener("click", () => {
    pendingReset = false;
    els.resetBtn.textContent = "Reset defaults";
    els.resetCancelBtn.hidden = true;
    setStatus("Reset cancelled.");
  });

  document.addEventListener("keydown", (e) => {
    if (els.settingsDialog.open) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      els.searchInput.focus();
    } else if ((e.key === "s" || e.key === "S") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      openSettings();
    }
  });
}

/* ---------------------------------- Boot ---------------------------------- */

renderHeaderAndLayout();
renderDial();
updateClock();
scheduleClock();
syncArtPlayback();
bindEvents();

// First time on the new storage key (fresh install or migrated from the old build): save once.
try {
  if (localStorage.getItem(STORAGE_KEY) === null) persist();
} catch {
  // ignore
}

// The page is fully usable before the backdrop exists: load it after the first paint.
requestAnimationFrame(() => setTimeout(startArt, 0));
