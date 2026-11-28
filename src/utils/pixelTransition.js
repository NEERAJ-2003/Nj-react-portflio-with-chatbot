/**
 * Pixel Ripple Dark / Light Mode Transition  (optimized)
 * ─────────────────────────────────────────────────────────────────────────
 * What changed vs. the original (all aimed at a steady 60/120 fps):
 *
 *  1. ONE clock. The clip-path animation is the source of truth; the canvas
 *     reads animation.currentTime every frame, so ring and reveal edge can
 *     never drift apart (the old version ran two independent timers with
 *     different durations in dark mode).
 *  2. Clip-path = 2 keyframes + cubic-bezier(1/3,0,2/3,1), which is exactly
 *     smoothstep t²(3-2t). Replaces 81 hand-built keyframes.
 *  3. Per-cell constants (distance, angle, hash) are computed ONCE, cells are
 *     counting-sorted by distance, so each frame touches only the ring's
 *     cells via an O(1) range lookup: no bbox scan, no sqrt/atan2/hash per
 *     frame.
 *  4. Draw calls are batched: cells are bucketed by (shade, alpha-level) and
 *     drawn as one path + one fill() per bucket (<= 96*4 style changes)
 *     instead of fillStyle + globalAlpha + fillRect for every cell.
 *  5. Canvas gets its own view-transition-name so it is painted INSIDE the
 *     view-transition tree (top-layer/popover content is rendered below it).
 *  6. CSS transitions are suspended while the snapshots are taken, and the
 *     default cross-fade on ::view-transition-*(root) is disabled.
 *
 * REQUIREMENT: onSwap must change the theme synchronously (class/attribute
 * on <html>). In React use flushSync(() => setTheme(...)) inside onSwap.
 * ─────────────────────────────────────────────────────────────────────────
 */

let isTransitioning = false;
let currentAnim = null;

// ── Accent themes ─────────────────────────────────────────────────────────
const ACCENT_MAP = {
  cobalt: "#699cff",
  emerald: "#00f5a0",
  violet: "#bf5af2",
  amber: "#ffb020",
};
const DARK_BG = [10, 13, 20];
const LIGHT_BG = [248, 250, 252];

const SHADES = 96;
const ALPHA_LEVELS = 4;
const ALPHA_MIN = 0.55;
const ALPHA_SPAN = 1 - ALPHA_MIN;
const BUCKETS = SHADES * ALPHA_LEVELS;

// ── Color utils ───────────────────────────────────────────────────────────
function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerpRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Returns BUCKETS rgba() strings, index = shade * ALPHA_LEVELS + alphaLevel.
 * Alpha is baked into the style so no per-cell globalAlpha writes are needed.
 */
function buildDualLut(accentHex, oldBg, newBg) {
  const acc = hexToRgb(accentHex);
  const dark = acc.map((c) => Math.round(c * 0.2));
  const light = lerpRgb(acc, [255, 255, 255], 0.52);

  const cycle = [
    oldBg,
    lerpRgb(oldBg, acc, 0.55),
    lerpRgb(acc, dark, 0.4),
    acc,
    light,
    lerpRgb(newBg, acc, 0.55),
    newBg,
    lerpRgb(newBg, acc, 0.55),
    light,
    acc,
    lerpRgb(acc, dark, 0.4),
    lerpRgb(oldBg, acc, 0.55),
  ];

  const segCount = cycle.length;
  const segLen = SHADES / segCount;
  const out = new Array(BUCKETS);

  for (let i = 0; i < SHADES; i++) {
    const seg = Math.floor(i / segLen);
    const frac = (i % segLen) / segLen;
    const rgb = lerpRgb(cycle[seg], cycle[(seg + 1) % segCount], frac);
    for (let a = 0; a < ALPHA_LEVELS; a++) {
      const alpha = ALPHA_MIN + (ALPHA_SPAN * (a + 1)) / ALPHA_LEVELS;
      out[i * ALPHA_LEVELS + a] = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha.toFixed(3)})`;
    }
  }
  return out;
}

const LUT_CACHE = new Map();
function getLut(accent, direction) {
  const key = `${accent}_${direction}`;
  let lut = LUT_CACHE.get(key);
  if (!lut) {
    const hex = ACCENT_MAP[accent] || ACCENT_MAP.cobalt;
    lut =
      direction === "toLight"
        ? buildDualLut(hex, DARK_BG, LIGHT_BG)
        : buildDualLut(hex, LIGHT_BG, DARK_BG);
    LUT_CACHE.set(key, lut);
  }
  return lut;
}

// ── Helpers ───────────────────────────────────────────────────────────────
function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function getOrigin(originEvent, isMobile) {
  if (originEvent) {
    const target = originEvent.currentTarget || originEvent.target;
    if (target && typeof target.getBoundingClientRect === "function") {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: Math.round(rect.left + rect.width / 2),
          y: Math.round(rect.top + rect.height / 2),
        };
      }
    }
    const touch = originEvent.touches?.[0] ?? originEvent.changedTouches?.[0];
    if (touch && typeof touch.clientX === "number" && touch.clientX > 0) {
      return { x: touch.clientX, y: touch.clientY };
    }
    if (typeof originEvent.clientX === "number" && originEvent.clientX > 0) {
      return { x: originEvent.clientX, y: originEvent.clientY };
    }
  }
  const w = document.documentElement.clientWidth || window.innerWidth || 1000;
  return { x: w - (isMobile ? 52 : 175), y: isMobile ? 38 : 44 };
}

function hash(cx, cy) {
  let h = (cx * 374761393 + cy * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// smoothstep; identical to cubic-bezier(1/3, 0, 2/3, 1)
const SMOOTH_EASING = "cubic-bezier(0.333333, 0, 0.666667, 1)";
function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

// ── Static ring index (built once per viewport/origin) ────────────────────
/**
 * Cells are counting-sorted by integer distance from the origin.
 * start[b] = index of first cell whose floor(dist) >= b, so all cells with
 * distance in [a, b) live in the slice [start[floor(a)], start[floor(b)]).
 * Build: O(N + D), where N = cells and D = max distance in px.
 */
export function buildRingIndex(W, H, cell, ox, oy) {
  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  const N = cols * rows;
  const half = cell * 0.5;

  const dist = new Float32Array(N);
  let maxD = 0;
  for (let cy = 0; cy < rows; cy++) {
    const dy = cy * cell + half - oy;
    for (let cx = 0; cx < cols; cx++) {
      const dx = cx * cell + half - ox;
      const d = Math.sqrt(dx * dx + dy * dy);
      dist[cy * cols + cx] = d;
      if (d > maxD) maxD = d;
    }
  }

  const bins = Math.ceil(maxD) + 2;
  const start = new Uint32Array(bins + 1);
  for (let i = 0; i < N; i++) start[(dist[i] | 0) + 1]++;
  for (let b = 1; b <= bins; b++) start[b] += start[b - 1];

  const cursor = start.slice(0, bins);
  const order = new Uint32Array(N);
  for (let i = 0; i < N; i++) order[cursor[dist[i] | 0]++] = i;

  const sx = new Float32Array(N);
  const sy = new Float32Array(N);
  const sd = new Float32Array(N);
  const sa = new Float32Array(N); // normalized angle [0,1]
  const sh = new Float32Array(N); // dither hash [0,1)
  const TWO_PI = Math.PI * 2;
  for (let k = 0; k < N; k++) {
    const i = order[k];
    const cx = i % cols;
    const cy = (i / cols) | 0;
    const x = cx * cell + half;
    const y = cy * cell + half;
    sx[k] = x;
    sy[k] = y;
    sd[k] = dist[i];
    sa[k] = (Math.atan2(y - oy, x - ox) + Math.PI) / TWO_PI;
    sh[k] = hash(cx, cy);
  }
  return { N, bins, start, sx, sy, sd, sa, sh };
}

/** Slice [lo, hi) of sorted cells that may lie within `band` of radius r. */
export function ringRange(index, r, band) {
  const { bins, start } = index;
  const a = Math.min(bins, Math.max(0, Math.floor(r - band)));
  const b = Math.min(bins, Math.max(0, Math.floor(r + band) + 1));
  return [start[a], start[b]];
}

let indexCache = { key: "", value: null };
function getRingIndex(W, H, cell, ox, oy) {
  const key = `${W}|${H}|${cell}|${ox}|${oy}`;
  if (indexCache.key !== key) {
    indexCache = { key, value: buildRingIndex(W, H, cell, ox, oy) };
  }
  return indexCache.value;
}

// ── One-time CSS ──────────────────────────────────────────────────────────
function ensureStyle() {
  if (document.getElementById("pixel-vt-style")) return;
  const s = document.createElement("style");
  s.id = "pixel-vt-style";
  s.textContent = `
::view-transition-group(root){animation:none}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
::view-transition-old(root){z-index:1}
::view-transition-new(root){z-index:2}
::view-transition-group(pixel-ring),
::view-transition-image-pair(pixel-ring),
::view-transition-new(pixel-ring){animation:none;mix-blend-mode:normal}
html.pixel-vt *,html.pixel-vt *::before,html.pixel-vt *::after{transition:none!important}
`;
  document.head.appendChild(s);
}

// ── Public API ────────────────────────────────────────────────────────────
export function triggerPixelTransition({
  targetMode = "dark",
  currentTheme = "cobalt",
  originEvent = null,
  onSwap,
  duration = 1800,
}) {
  if (isTransitioning) return;

  if (
    typeof document === "undefined" ||
    typeof document.startViewTransition !== "function" ||
    prefersReducedMotion()
  ) {
    onSwap?.();
    return;
  }

  isTransitioning = true;
  ensureStyle();

  const root = document.documentElement;
  const W = root.clientWidth || window.innerWidth;
  const H = window.innerHeight;
  const isMobile = W < 768;
  const { x: originX, y: originY } = getOrigin(originEvent, isMobile);

  const cell = isMobile ? 12 : 10;
  const baseBand = Math.min(W, H) * 0.22;
  const maxCornerDist = Math.hypot(
    Math.max(originX, W - originX),
    Math.max(originY, H - originY)
  );
  const maxR = maxCornerDist + baseBand;
  const startR = Math.min(40, maxR * 0.03);

  const accent = currentTheme || root.getAttribute("data-theme") || "cobalt";
  const lut = getLut(accent, targetMode === "light" ? "toLight" : "toDark");

  const index = getRingIndex(W, H, cell, originX, originY);
  const { N, start, sx, sy, sd, sa, sh } = index;

  // Scratch buffers (reused every frame, zero GC)
  const head = new Int32Array(BUCKETS);
  const next = new Int32Array(N);
  const slotCell = new Uint32Array(N);
  const slotSize = new Float32Array(N);

  // ── Canvas ──────────────────────────────────────────────────────────────
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;" +
    "border:0;padding:0;margin:0;background:transparent;view-transition-name:pixel-ring";

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) {
    onSwap?.();
    isTransitioning = false;
    return;
  }
  ctx.scale(dpr, dpr);

  // ── Render one frame for eased progress p ∈ [0,1] ───────────────────────
  function render(p) {
    ctx.clearRect(0, 0, W, H);

    const r = startR + p * (maxR - startR); // same radius as the clip-path
    const band = baseBand * Math.min(1, 0.08 + Math.sqrt(p) * 1.15);
    const invBand = 1 / band;
    const bandX3 = 1 / (band * 3);

    const [lo, hi] = ringRange(index, r, band);

    head.fill(-1);
    let m = 0;

    for (let k = lo; k < hi; k++) {
      const d = sd[k];
      const u = Math.abs(d - r) * invBand;
      if (u >= 1) continue;

      const f = (1 - u) * (0.7 + 0.5 * sh[k]);
      const size = cell * Math.min(1, f * 1.15);
      if (size < 1.2) continue;

      let t = (sa[k] + (d - r) * bandX3) % 1;
      if (t < 0) t += 1;
      const shade = (t * SHADES) | 0;

      const alpha = Math.min(1, ALPHA_MIN + 0.45 * f);
      let aq = ((alpha - ALPHA_MIN) * (ALPHA_LEVELS / ALPHA_SPAN)) | 0;
      if (aq >= ALPHA_LEVELS) aq = ALPHA_LEVELS - 1;

      const key = shade * ALPHA_LEVELS + aq;
      slotCell[m] = k;
      slotSize[m] = size;
      next[m] = head[key];
      head[key] = m;
      m++;
    }

    // One path + one fill per bucket (cells never overlap, so this is exact)
    for (let key = 0; key < BUCKETS; key++) {
      let j = head[key];
      if (j < 0) continue;
      ctx.fillStyle = lut[key];
      ctx.beginPath();
      while (j >= 0) {
        const k = slotCell[j];
        const s = slotSize[j];
        ctx.rect(sx[k] - s * 0.5, sy[k] - s * 0.5, s, s);
        j = next[j];
      }
      ctx.fill();
    }
  }

  // ── Lifecycle ───────────────────────────────────────────────────────────
  let cleanedUp = false;
  let rafId = 0;

  function cleanup() {
    if (cleanedUp) return;
    cleanedUp = true;
    if (rafId) cancelAnimationFrame(rafId);
    canvas.remove();
    root.classList.remove("pixel-vt");
    if (currentAnim) {
      try {
        currentAnim.cancel();
      } catch { }
      currentAnim = null;
    }
    isTransitioning = false;
  }

  // Let the click's paint finish before the old snapshot is captured.
  requestAnimationFrame(() => {
    if (cleanedUp) return;

    root.classList.add("pixel-vt");

    let transition;
    try {
      transition = document.startViewTransition(() => {
        onSwap?.();
        root.appendChild(canvas); // part of the NEW state → painted in the VT tree
      });
    } catch {
      onSwap?.();
      cleanup();
      return;
    }

    transition.ready
      .then(() => {
        if (cleanedUp) return;
        root.classList.remove("pixel-vt");

        currentAnim = root.animate(
          [
            { clipPath: `circle(${startR}px at ${originX}px ${originY}px)` },
            { clipPath: `circle(${maxR}px at ${originX}px ${originY}px)` },
          ],
          {
            duration,
            easing: SMOOTH_EASING,
            pseudoElement: "::view-transition-new(root)",
            fill: "forwards",
          }
        );

        const t0 = performance.now();
        render(0);

        const frame = (now) => {
          if (cleanedUp) return;
          // Drive the ring from the clip animation's own clock.
          const ct = currentAnim?.currentTime;
          const raw = ct == null ? now - t0 : Number(ct);
          const t = Math.min(1, Math.max(0, raw / duration));
          render(smoothstep(t));
          if (t < 1) rafId = requestAnimationFrame(frame);
        };
        rafId = requestAnimationFrame(frame);
      })
      .catch(cleanup);

    transition.finished.finally(cleanup);
  });
}