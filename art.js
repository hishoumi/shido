/*
 * art.js: a small halftone renderer for the Torii backdrop.
 *
 * The scene itself (ascii/pieces/sea-torii-sunset.js) is unchanged. What changed is how a
 * frame reaches the screen. The stock runtime rebuilds ~55k dots per frame on a canvas that
 * can reach 4K. This one:
 *
 *   - draws one dot per source cell (192 x 108) from pre-rendered sprites
 *   - keeps the previous frame's dot per cell and repaints only the cells that changed
 *     (the sky, gate and rocks never change, so most cells are skipped)
 *   - draws at a capped backing resolution and lets the browser scale the canvas
 *   - allocates nothing per frame (typed arrays only), so there is no GC stutter
 *   - lowers its own frame rate if a machine cannot keep up
 */

// Dot radius per tone step, in cells. The stock runtime packs ~2.7 overlapping dots per cell;
// with one dot per cell these radii give the same ink coverage (the top step fills its cell).
const RADII = [0.09, 0.22, 0.37, 0.53];
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // 4x4 Bayer: stable dithering between steps
const LEVEL_VALUE = [0.135, 0.257, 0.378, 0.51, 0.635, 0.757, 0.878, 1]; // U+2581..U+2588 ink coverage
const SAT = 0.82;                                          // colour lift, from the piece's own tuning
const CURVE = 1.1;
const LO = 0.04;
const HI = 0.985;
const LUT_N = 1024;

const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Lift the brightest channel toward 255 while keeping hue, so small dots still read as colour.
function brighten(hex, k) {
  const v = hexRGB(hex);
  const f = (255 / Math.max(...v, 1)) * k + (1 - k);
  return `rgb(${v.map((c) => Math.round(Math.min(255, c * f))).join(",")})`;
}

export async function createArt({ canvas, piece, fps = 12, width = 1280, dpr = 1 }) {
  const mod = await import(`./ascii/pieces/${piece}.js`);
  const { cols, rows, palette } = mod.meta;
  const frameAt = mod.default();
  const N = cols * rows;
  const ctx = canvas.getContext("2d");

  // Per-colour tables, indexed by the palette key's char code.
  const lum = new Float32Array(128).fill(-1);
  const fills = new Array(128);
  for (const key of Object.keys(palette)) {
    const code = key.charCodeAt(0);
    if (code >= 128) continue;
    const [r, g, b] = hexRGB(palette[key]);
    lum[code] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    fills[code] = brighten(palette[key], SAT);
  }

  // Per-cell scratch, allocated once.
  const vals = new Float32Array(N);   // brightness of each cell (-1 = empty)
  const keys = new Uint8Array(N);     // palette key of each cell
  const next = new Uint16Array(N);    // dot wanted for this frame (0 = none)
  const cur = new Uint16Array(N);     // dot currently on the canvas

  let cell = 0;
  let sprites = [];
  let haveFrame = false;
  let calibrated = false;
  let lo = 0;
  let hi = 1;
  const tLut = new Float32Array(LUT_N + 1);
  for (let i = 0; i <= LUT_N; i++) tLut[i] = Math.pow(i / LUT_N, CURVE);

  const stats = { fps, costMs: 0, dirty: 0, cell: 0 };

  function decode(frame) {
    const T = frame.text;
    const C = frame.color;
    const stride = cols + 1; // rows are joined by "\n"
    for (let r = 0; r < rows; r++) {
      const base = r * stride;
      const o = r * cols;
      for (let c = 0; c < cols; c++) {
        const lv = T.charCodeAt(base + c) - 0x2581;
        const k = C.charCodeAt(base + c);
        const l = lv >= 0 && lv < 8 && k < 128 ? lum[k] : -1;
        keys[o + c] = k;
        vals[o + c] = l < 0 ? -1 : LEVEL_VALUE[lv] * l;
      }
    }
    if (!calibrated) calibrate();
    quantize();
  }

  // Tone range from the first frame (percentiles of a 512-bin histogram). Fixed afterwards so
  // dots only change where the scene actually changes, never because the whole range drifted.
  function calibrate() {
    let vmax = 0;
    let n = 0;
    for (let i = 0; i < N; i++) if (vals[i] > vmax) vmax = vals[i];
    const HB = 512;
    const hist = new Uint32Array(HB);
    for (let i = 0; i < N; i++) {
      if (vals[i] >= 0) {
        hist[Math.min(HB - 1, Math.floor((vals[i] / (vmax || 1)) * HB))]++;
        n++;
      }
    }
    const P = (q) => {
      let acc = 0;
      const want = q * n;
      for (let k = 0; k < HB; k++) {
        acc += hist[k];
        if (acc >= want) return ((k + 0.5) / HB) * vmax;
      }
      return vmax;
    };
    lo = P(LO);
    hi = Math.max(P(HI), lo + 1e-4);
    calibrated = true;
  }

  function quantize() {
    const span = hi - lo;
    for (let y = 0; y < rows; y++) {
      const o = y * cols;
      const by = (y & 3) << 2;
      for (let x = 0; x < cols; x++) {
        const i = o + x;
        const v = vals[i];
        if (v < 0) { next[i] = 0; continue; }
        let u = (v - lo) / span;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const t = tLut[(u * LUT_N) | 0];
        let lvl = Math.floor(t * 4 - 0.5);
        const frac = t * 4 - 0.5 - lvl;
        if (frac > (B4[by | (x & 3)] + 0.5) / 16) lvl++;
        if (lvl < 0) { next[i] = 0; continue; }
        if (lvl > 3) lvl = 3;
        next[i] = ((keys[i] << 2) | lvl) + 1;
      }
    }
  }

  function sprite(code) {
    let s = sprites[code];
    if (s !== undefined) return s;
    const k = (code - 1) >> 2;
    const lvl = (code - 1) & 3;
    const rad = RADII[lvl] * cell;
    if (rad < 0.3) return (sprites[code] = null);
    s = document.createElement("canvas");
    s.width = s.height = cell;
    const g = s.getContext("2d");
    g.fillStyle = fills[k];
    g.beginPath();
    g.arc(cell / 2, cell / 2, rad, 0, Math.PI * 2);
    g.fill();
    return (sprites[code] = s);
  }

  // Repaint only the cells whose dot changed since the last paint.
  function paint() {
    let dirty = 0;
    for (let i = 0; i < N; i++) {
      const s = next[i];
      const prev = cur[i];
      if (s === prev) continue;
      cur[i] = s;
      const x = (i % cols) * cell;
      const y = ((i / cols) | 0) * cell;
      if (prev) ctx.clearRect(x, y, cell, cell);
      if (s) {
        const sp = sprite(s);
        if (sp) ctx.drawImage(sp, x, y);
      }
      dirty++;
    }
    stats.dirty = dirty;
  }

  // ---- sizing ------------------------------------------------------------------------------
  // cssWidth: how wide the art should appear on screen. The backing store is capped, and the
  // browser scales it, so a 4K display costs the same as a laptop.
  function resize(cssWidth, dpr = 1) {
    const backing = Math.min(2304, Math.max(768, cssWidth * Math.min(dpr, 1.5)));
    const nextCell = Math.max(4, Math.min(12, Math.round(backing / cols)));
    canvas.style.width = `${Math.round(cssWidth)}px`;
    canvas.style.height = `${Math.round((cssWidth * rows) / cols)}px`;
    if (nextCell === cell) return;
    cell = nextCell;
    stats.cell = cell;
    sprites = [];
    canvas.width = cols * cell; // resets the bitmap
    canvas.height = rows * cell;
    cur.fill(0);
    if (haveFrame) paint();
  }

  // ---- playback ----------------------------------------------------------------------------
  const TIERS = [fps, 8, 5];
  let tier = 0;
  let raf = 0;
  let playing = false;
  let clock = 0;
  let last = 0;
  let cost = 0;
  let frames = 0;
  let gap = 1000 / 60;   // smoothed time between browser frames
  let lastRaf = 0;

  function render() {
    const s = performance.now();
    decode(frameAt(clock));
    paint();
    haveFrame = true;
    const c = performance.now() - s;
    cost = cost ? cost * 0.85 + c * 0.15 : c;
    stats.costMs = Math.round(cost * 10) / 10;
    // Safety net: if drawing is slow, or the browser as a whole is delivering fewer than ~40
    // frames per second while the backdrop plays (software rendering, a weak GPU, a busy
    // machine), step the backdrop's rate down instead of letting the page stutter.
    if (++frames % 24 === 0 && (cost > 14 || gap > 25) && tier < TIERS.length - 1) {
      tier++;
      gap = 1000 / 60;
      stats.fps = TIERS[tier];
    }
  }

  function loop(ts) {
    raf = requestAnimationFrame(loop);
    const g = ts - lastRaf;
    lastRaf = ts;
    if (g < 250) gap = gap * 0.95 + g * 0.05; // smoothed browser frame time; ignores tab switches
    const dt = ts - last;
    if (dt < 1000 / TIERS[tier] - 2) return;
    last = ts;
    clock += Math.min(dt, 250) / 1000;
    render();
  }

  function play() {
    if (playing) return;
    playing = true;
    last = lastRaf = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
  }

  resize(width, dpr);
  render(); // first frame, so a paused or reduced-motion page still shows the scene

  return { resize, play, pause, stats, get playing() { return playing; } };
}
