// Interactive demo harness: minimal Home Assistant element stubs, preview stage,
// live configuration controls, and global city gallery. Forecast simulation lives in sim.js.
//
// Supported query parameters: city, cond, time (local HH:MM), lang, timefmt,
// layout (card, landscape, portrait), scenery, quality, width, height, theme (light, dark).
// panel=0 isolates the card for captures; gallery=0 omits the city grid.
// State updates sync back to the query string via history.replaceState for shareable links.

import { CITIES, CONDITIONS, DemoHass, clock, localParts } from "./sim.js";

// Home Assistant element stubs

customElements.define(
  "ha-card",
  class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" }).innerHTML = `<style>
        :host { display: block; position: relative; overflow: hidden;
          background: var(--ha-card-background, var(--card-background-color, #fff));
          border-radius: var(--ha-card-border-radius, 12px);
          border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color));
          box-shadow: var(--ha-card-box-shadow, none); color: var(--primary-text-color); }
      </style><slot></slot>`;
    }
  },
);

// Application state and URL hydration

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const params = new URLSearchParams(location.search);

// The demo opens in the cinema tier wherever the browser can run it (WebGL 2 with float
// render targets), matching the README images. The card still steps down to high on
// devices that cannot keep up, and Auto stays one tap away.
function cinemaCapable() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const ok = !!gl && !!gl.getExtension("EXT_color_buffer_float");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

const DEFAULTS = {
  city: "rome",
  cond: "mixed",
  lang: "en",
  timefmt: "language",
  layout: "card",
  scenery: "mountains",
  quality: cinemaCapable() ? "cinema" : "auto",
  width: 440,
  height: 220,
};
const state = { ...DEFAULTS };
for (const key of Object.keys(DEFAULTS)) {
  const value = params.get(key);
  if (value === null) continue;
  state[key] = typeof DEFAULTS[key] === "number" ? Number(value) || DEFAULTS[key] : value;
}
if (!CITIES[state.city]) state.city = DEFAULTS.city;

const theme = params.get("theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
if (theme === "dark") root.dataset.theme = "dark";
if (params.get("panel") === "0") root.dataset.bare = "";

// Target viewport dimensions (CSS px) for landscape and portrait wall panels.
const PANELS = { landscape: [1280, 800], portrait: [800, 1280] };
const LAYOUTS = [
  ["card", "Card", "Standard dashboard card"],
  ["landscape", "Wall panel", "Wall panel in landscape orientation"],
  ["portrait", "Wall portrait", "Wall panel in portrait orientation"],
];
const LANGS = [
  ["en", "EN", "English"],
  ["it", "IT", "Italiano"],
  ["de", "DE", "Deutsch"],
  ["fr", "FR", "Français"],
  ["es", "ES", "Español"],
  ["cs", "CS", "Čeština"],
  ["nb", "NB", "Norsk bokmål"],
];
const GALLERY = [
  ["tokyo", "clear-night"],
  ["london", "rainy"],
  ["oslo", "snowy"],
  ["newyork", "lightning-rainy"],
  ["sydney", "partlycloudy"],
  ["reykjavik", "fog"],
  ["singapore", "lightning"],
  ["svalbard", "snowy"],
];
const condName = (key) => CONDITIONS.find(([k]) => k === key)?.[1] ?? (key === "clear-night" ? "Clear night" : key);

// Control bindings

/** Populates a container with radio controls styled as chips or segmented buttons. */
function radios(container, options, value, onChange) {
  const name = container.id;
  container.replaceChildren(
    ...options.map(([key, label, title]) => {
      const item = document.createElement("label");
      if (title) item.title = title;
      const input = document.createElement("input");
      input.type = "radio";
      input.name = name;
      input.value = key;
      input.checked = key === value;
      if (title) input.setAttribute("aria-label", title);
      const text = document.createElement("span");
      text.textContent = label;
      item.append(input, text);
      return item;
    }),
  );
  container.addEventListener("change", (e) => onChange(e.target.value));
}
const setRadio = (id, value) => {
  for (const input of $(id).querySelectorAll("input")) input.checked = input.value === value;
};

radios($("layout"), LAYOUTS, state.layout, (v) => {
  state.layout = v;
  reconfigure();
});
radios($("city"), Object.entries(CITIES).map(([k, c]) => [k, c.name]), state.city, (v) => {
  // Preserve the current local time of day when switching cities.
  const keep = localMinutes(state.city);
  state.city = v;
  setLocalTime(keep);
  refreshAll();
});
radios($("cond"), CONDITIONS, state.cond, (v) => {
  state.cond = v;
  refreshAll();
});
radios($("scenery"), [["mountains", "Mountains"], ["hills", "Hills"], ["none", "Open"]], state.scenery, (v) => {
  state.scenery = v;
  reconfigure();
});
radios(
  $("quality"),
  [
    ["auto", "Auto"],
    ["low", "Low"],
    ["medium", "Medium"],
    ["high", "High"],
    ["cinema", "Cinema", "WebGL 2 volumetric clouds and light shafts"],
  ],
  state.quality,
  (v) => {
    state.quality = v;
    reconfigure();
  },
);
radios($("lang"), LANGS, state.lang, (v) => {
  state.lang = v;
  refreshAll();
});
radios($("timefmt"), [["language", "Auto"], ["24", "24 h"], ["12", "12 h"]], state.timefmt, (v) => {
  state.timefmt = v;
  refreshAll();
});
$("width").value = state.width;
$("height").value = state.height;

// Solar timeline and local clock helpers

function localMinutes(city) {
  const p = localParts(Date.now(), CITIES[city].tz);
  return p.hour * 60 + p.minute;
}
function setLocalTime(minutes) {
  clock.offset += (minutes - localMinutes(state.city)) * 60000;
}
if (params.get("time")) {
  const [h, m] = params.get("time").split(":").map(Number);
  setLocalTime(h * 60 + (m || 0));
}

/** Computes approximate solar altitude in degrees for the time-slider gradient. */
function sunAltitude(ms, lat, lon) {
  const RAD = Math.PI / 180;
  const n = (ms - 946728000000) / 86400000;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lambda = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const lst = ((280.46061837 + 360.98564736629 * n + lon) * RAD) % (2 * Math.PI);
  const ha = lst - ra;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha)) / RAD;
}

// Diurnal sky color stops indexed by solar altitude (night, blue hour, twilight, golden hour, day).
const SKY = [
  [-90, [20, 26, 52]],
  [-12, [24, 32, 64]],
  [-6, [62, 64, 124]],
  [-1, [214, 120, 112]],
  [4, [244, 184, 110]],
  [14, [124, 190, 238]],
  [90, [92, 170, 232]],
];
function skyAt(alt) {
  for (let i = 1; i < SKY.length; i++) {
    const [a1, c1] = SKY[i];
    const [a0, c0] = SKY[i - 1];
    if (alt <= a1) {
      const k = (alt - a0) / (a1 - a0);
      return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * k)).join(",")})`;
    }
  }
  return `rgb(${SKY[SKY.length - 1][1].join(",")})`;
}

const hhmm = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(Math.round(minutes) % 60).padStart(2, "0")}`;

// Renders the diurnal light gradient on the time scrubber and calculates local sunrise/sunset.
let dayKey = "";
function paintDay() {
  const city = CITIES[state.city];
  const now = Date.now();
  const p = localParts(now, city.tz);
  const key = `${state.city}|${p.key}`;
  if (key === dayKey) return;
  dayKey = key;
  const midnight = now - (p.hour * 60 + p.minute) * 60000;
  const stops = [];
  const events = [];
  let prev;
  for (let m = 0; m <= 1440; m += 15) {
    const alt = sunAltitude(midnight + m * 60000, city.lat, city.lon);
    stops.push(`${skyAt(alt)} ${((m / 1440) * 100).toFixed(2)}%`);
    if (prev !== undefined && (prev < -0.83) !== (alt < -0.83)) {
      const at = m - 15 + (15 * (-0.83 - prev)) / (alt - prev);
      events.push([alt > prev ? "Sunrise" : "Sunset", at]);
    }
    prev = alt;
  }
  $("time").style.setProperty("--day", `linear-gradient(90deg, ${stops.join(", ")})`);
  let text;
  if (events.length) text = events.map(([name, at]) => `${name} ${hhmm(at)}`).join(" · ");
  else text = prev > 0 ? "Midnight sun, remaining above the horizon all day" : "Polar night, remaining below the horizon all day";
  $("sunOut").textContent = text;
}

// Card configuration, YAML export, and stage sizing

function cardConfig(extra = {}) {
  const kiosk = !!PANELS[state.layout];
  return {
    type: "custom:cielo-weather-card",
    entity: "weather.demo",
    layout: kiosk ? "kiosk" : "card",
    scenery: state.scenery,
    quality: state.quality,
    sky_height: state.height,
    show_metrics: $("show_metrics").checked,
    show_hourly: $("show_hourly").checked,
    show_daily: $("show_daily").checked,
    show_clock: $("show_clock").checked,
    animations: $("animations").checked,
    ...extra,
  };
}
const TILE = { layout: "card", show_hourly: false, show_daily: false, sky_height: 200 };

// Gallery tiles cap quality at "high" so eight previews do not allocate eight WebGL 2
// cloud volumes (~72 MB VRAM) or hit browser WebGL context limits.
const tileConfig = () => cardConfig({ ...TILE, quality: state.quality === "cinema" ? "high" : state.quality });
// Serializes non-default card options as minimal Home Assistant YAML.
function yaml() {
  const c = cardConfig();
  const lines = [["type", "custom:cielo-weather-card"], ["entity", "weather.home"]];
  if (c.layout === "kiosk") lines.push(["layout", "kiosk"]);
  if (c.scenery !== "mountains") lines.push(["scenery", c.scenery]);
  if (c.quality !== "auto") lines.push(["quality", c.quality]);
  if (c.layout === "card" && c.sky_height !== 220) lines.push(["sky_height", c.sky_height]);
  for (const key of ["show_metrics", "show_hourly", "show_daily"]) if (!c[key]) lines.push([key, false]);
  if (c.layout === "kiosk" && !c.show_clock) lines.push(["show_clock", false]);
  if (!c.animations) lines.push(["animations", false]);
  return lines;
}
function renderYaml() {
  const pre = $("yaml");
  pre.replaceChildren(
    ...yaml().flatMap(([key, value], i) => {
      const k = document.createElement("span");
      k.className = "k";
      k.textContent = key;
      return [...(i ? ["\n"] : []), k, `: ${value}`];
    }),
  );
}

// Applies explicit card width or scales a full-resolution wall panel to fit the stage.
function applySize() {
  const frame = $("main-frame");
  const slot = $("main-slot");
  const panel = PANELS[state.layout];
  frame.classList.toggle("wall", !!panel);
  for (const el of document.querySelectorAll(".card-only")) el.hidden = !!panel;
  for (const el of document.querySelectorAll(".kiosk-only")) el.hidden = !panel;
  if (!panel) {
    frame.style.width = `${state.width}px`;
    frame.style.height = "";
    slot.style.cssText = "";
    return;
  }
  const [w, h] = panel;
  const body = $("stage-body");
  const cs = getComputedStyle(body);
  const roomW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const roomH = mobileQuery.matches ? innerHeight * 0.72 : Math.max(380, innerHeight - 230);
  const k = Math.min(1, roomW / w, roomH / h);
  frame.style.width = `${Math.floor(w * k)}px`;
  frame.style.height = `${Math.floor(h * k)}px`;
  // Override --cw-kiosk-height so the kiosk layout tracks the virtual tablet frame, not the window.
  slot.style.cssText = `width:${w}px;height:${h}px;--cw-kiosk-height:${h}px;transform:scale(${k})`;
}

// Reflects non-default state in the query string without pushing history entries.
function syncUrl() {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(state)) if (value !== DEFAULTS[key]) q.set(key, value);
  if (clock.offset !== 0 && !playTimer) q.set("time", hhmm(localMinutes(state.city)));
  if (root.dataset.theme === "dark") q.set("theme", "dark");
  for (const key of ["panel", "gallery"]) if (params.has(key)) q.set(key, params.get(key));
  const search = q.toString();
  history.replaceState(null, "", search ? `?${search}` : location.pathname);
}

let main;
let mainHass;
const gallery = [];

function updateLabels() {
  const city = CITIES[state.city];
  const minutes = localMinutes(state.city);
  $("time").value = minutes;
  $("timeOut").textContent = hhmm(minutes);
  $("dateOut").textContent = new Intl.DateTimeFormat("en-GB", {
    timeZone: city.tz,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  $("time").setAttribute("aria-valuetext", `${hhmm(minutes)} in ${city.name}`);
  $("widthOut").textContent = `${state.width} px`;
  $("heightOut").textContent = `${state.height} px`;
  const dark = root.dataset.theme === "dark";
  $("theme").setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  $("theme").setAttribute("aria-pressed", String(dark));
  paintDay();
  renderYaml();
  syncUrl();
}

function refreshAll() {
  mainHass.opts = { ...mainHass.opts, ...state };
  mainHass.refresh();
  for (const g of gallery) {
    g.opts.lang = state.lang;
    g.opts.timefmt = state.timefmt;
    g.refresh();
  }
  updateLabels();
}

function reconfigure() {
  main.setConfig(cardConfig());
  for (const g of gallery) g.card.setConfig(tileConfig());
  applySize();
  refreshAll();
}

// World gallery

function buildGallery() {
  for (const [city, cond] of GALLERY) {
    const tile = document.createElement("div");
    tile.className = "tile";
    const card = document.createElement("cielo-weather-card");
    card.setConfig(tileConfig());
    const foot = document.createElement("div");
    foot.className = "tile-foot";
    const caption = document.createElement("span");
    caption.textContent = `${CITIES[city].name} · ${condName(cond)}`;
    const open = document.createElement("button");
    open.type = "button";
    open.className = "btn ghost small";
    open.textContent = "Preview";
    open.setAttribute("aria-label", `Preview ${CITIES[city].name}, ${condName(cond)}`);
    // Load the selected city and weather condition at the same instant in time.
    open.addEventListener("click", () => {
      state.city = city;
      state.cond = cond;
      setRadio("city", city);
      setRadio("cond", cond);
      refreshAll();
      $("top").scrollIntoView({ block: "start" });
    });
    foot.append(caption, open);
    tile.append(card, foot);
    $("gallery").appendChild(tile);
    gallery.push(new DemoHass(card, { city, cond, lang: state.lang, timefmt: state.timefmt }));
  }
}

// Responsive right sidebar (docked on desktop, swipe-to-dismiss popover drawer on mobile)

const mobileQuery = matchMedia("(max-width: 980px)");
const drawer = $("drawer");
const drawerScroller = $("drawer-scroller");
const drawerSheet = $("drawer-sheet");
const drawerToggle = $("drawer-toggle");
const drawerClose = $("drawer-close");
const topbar = $("topbar");
const workspace = $("top");

function syncDrawerMode() {
  if (mobileQuery.matches) {
    drawer.setAttribute("role", "dialog");
    drawerToggle.setAttribute("aria-expanded", drawer.hasAttribute("aria-modal") ? "true" : "false");
  } else {
    if (drawer.hasAttribute("aria-modal")) {
      drawer.hidePopover();
      topbar.inert = false;
      workspace.inert = false;
      drawer.removeAttribute("aria-modal");
    }
    drawer.removeAttribute("role");
    drawerToggle.setAttribute("aria-expanded", String(!root.hasAttribute("data-sidebar-closed")));
  }
}

let drawerSettled = false;

async function openMobileDrawer() {
  if (drawer.hasAttribute("aria-modal")) return;
  drawerSettled = false;
  drawer.showPopover();
  topbar.inert = true;
  workspace.inert = true;
  drawer.setAttribute("aria-modal", "true");
  drawerScroller.scrollTo({ left: 0, behavior: "instant" });
  // Wait two frames so the initial closed scroll offset commits before smooth slide-in.
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  drawerScroller.scrollTo({ left: drawerSheet.offsetWidth, behavior: "auto" });
}

function closeMobileDrawer() {
  if (!drawer.hasAttribute("aria-modal")) return;
  drawerSettled = true;
  drawerScroller.scrollTo({ left: 0, behavior: "auto" });
}

function onMobileDrawerClosed() {
  if (!drawer.hasAttribute("aria-modal")) return;
  drawerSettled = false;
  drawer.hidePopover();
  topbar.inert = false;
  workspace.inert = false;
  drawer.removeAttribute("aria-modal");
  drawerToggle.setAttribute("aria-expanded", "false");
  drawerToggle.focus();
}

const drawerObserver = new IntersectionObserver(
  (entries) => {
    if (!mobileQuery.matches || !drawer.hasAttribute("aria-modal")) return;
    const entry = entries[entries.length - 1];
    if (entry.intersectionRatio >= 0.5) {
      drawerSettled = true;
      drawerToggle.setAttribute("aria-expanded", "true");
    } else if (entry.intersectionRatio < 0.01 && drawerSettled) {
      onMobileDrawerClosed();
    }
  },
  { root: drawer, threshold: [0.01, 0.5, 1] },
);
drawerObserver.observe(drawerSheet);

if (!CSS.supports("animation-timeline: scroll()")) {
  drawerScroller.addEventListener(
    "scroll",
    () => {
      if (!mobileQuery.matches || !drawerSheet.offsetWidth) return;
      drawer.style.setProperty("--drawer-backdrop", String(drawerScroller.scrollLeft / drawerSheet.offsetWidth));
    },
    { passive: true },
  );
}

drawerToggle.addEventListener("click", () => {
  if (mobileQuery.matches) {
    if (drawer.hasAttribute("aria-modal")) closeMobileDrawer();
    else openMobileDrawer();
    return;
  }
  const closed = root.toggleAttribute("data-sidebar-closed");
  drawerToggle.setAttribute("aria-expanded", String(!closed));
  // Re-evaluate wall panel scale after the workspace width transition finishes.
  setTimeout(applySize, 260);
});

drawerClose.addEventListener("click", closeMobileDrawer);
drawer.addEventListener("click", (ev) => {
  if (mobileQuery.matches && !drawerSheet.contains(ev.target)) closeMobileDrawer();
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && mobileQuery.matches && drawer.hasAttribute("aria-modal")) closeMobileDrawer();
});
mobileQuery.addEventListener("change", () => {
  syncDrawerMode();
  applySize();
});
syncDrawerMode();

// Event listeners

$("time").addEventListener("input", (e) => {
  stopPlay();
  setLocalTime(Number(e.target.value));
  refreshAll();
});
$("width").addEventListener("input", (e) => {
  state.width = Number(e.target.value);
  applySize();
  updateLabels();
});
$("height").addEventListener("input", (e) => {
  state.height = Number(e.target.value);
  main.setConfig(cardConfig());
  updateLabels();
});
for (const id of ["show_metrics", "show_hourly", "show_daily", "show_clock", "animations"]) {
  $(id).addEventListener("change", reconfigure);
}
$("theme").addEventListener("click", () => {
  if (root.dataset.theme === "dark") delete root.dataset.theme;
  else root.dataset.theme = "dark";
  refreshAll();
});
$("live").addEventListener("click", () => {
  stopPlay();
  clock.offset = 0;
  refreshAll();
});
$("copy").addEventListener("click", async () => {
  const text = yaml()
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    $("copy").textContent = "Copied";
  } catch {
    $("copy").textContent = "Copy manually";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 1600);
});
$("copy-repo")?.addEventListener("click", async () => {
  const stateEl = $("copy-repo").querySelector(".copy-state");
  try {
    await navigator.clipboard.writeText("fabioscarparo/cielo-weather-card");
    stateEl.textContent = "Copied";
  } catch {
    stateEl.textContent = "Copy manually";
  }
  setTimeout(() => (stateEl.textContent = "Copy"), 1600);
});
$("jump-yaml")?.addEventListener("click", async () => {
  if (mobileQuery.matches) {
    await openMobileDrawer();
  } else if (root.hasAttribute("data-sidebar-closed")) {
    root.removeAttribute("data-sidebar-closed");
    drawerToggle.setAttribute("aria-expanded", "true");
  }
  $("yaml-group").scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// Time-lapse playback advancing 6 simulated minutes every 100 ms (1 hour/sec).
let playTimer = null;
function stopPlay() {
  if (!playTimer) return;
  clearInterval(playTimer);
  playTimer = null;
  $("play").setAttribute("aria-pressed", "false");
  $("play").setAttribute("aria-label", "Play day time-lapse");
  syncUrl();
}
$("play").addEventListener("click", () => {
  if (playTimer) return stopPlay();
  $("play").setAttribute("aria-pressed", "true");
  $("play").setAttribute("aria-label", "Pause time-lapse");
  playTimer = setInterval(() => {
    clock.offset += 6 * 60000;
    mainHass.refresh();
    updateLabels();
  }, 100);
});

// Keep live wall-clock labels current while time-lapse is paused.
setInterval(() => {
  if (!playTimer) updateLabels();
}, 20000);

// Bootstrap

async function start() {
  customElements.define("home-assistant", class extends HTMLElement {});
  await import("../dist/cielo-weather-card.js");
  await customElements.whenDefined("cielo-weather-card");

  main = document.createElement("cielo-weather-card");
  main.setConfig(cardConfig());
  $("main-slot").appendChild(main);
  mainHass = new DemoHass(main, { ...state });
  new ResizeObserver(applySize).observe($("stage-body"));
  addEventListener("resize", applySize);
  applySize();

  if (params.get("gallery") === "0") $("gallery").closest("section").hidden = true;
  else buildGallery();
  updateLabels();
}

start();
