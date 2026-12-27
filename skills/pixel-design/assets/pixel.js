/*
 * pixel.js: a small, dependency-free pixel-art painter.
 *
 * A scene paints into a Grid (one array entry per art pixel). In the browser,
 * mount() shows the grid on a <canvas> at a whole-number scale. In Node,
 * scripts/render.mjs writes the same grid to a PNG. Nothing is ever
 * antialiased, because there is no drawing API underneath to antialias it.
 *
 * Colours are '#rrggbb'. null means transparent.
 */

const cache = new Map();
/** '#rrggbb' -> packed ABGR integer (the byte order ImageData wants). */
export function pack(hex) {
  if (typeof hex === 'number') return hex;
  let v = cache.get(hex);
  if (v === undefined) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Expected a #rrggbb colour, got "${hex}"`);
    const n = parseInt(hex.slice(1), 16);
    v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    cache.set(hex, v);
  }
  return v;
}

/** Seeded random generator: the same seed always paints the same scene. */
export function random(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + next() * (hi - lo);
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

/* ---------- colour ---------------------------------------------------- */

function toLab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromLab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => {
    c = Math.min(1, Math.max(0, c));
    c = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(c * 255).toString(16).padStart(2, '0');
  }).join('');
}

/** Perceptual mix. mix(a, b, 0) is a, mix(a, b, 1) is b. */
export function mix(a, b, t) {
  const p = toLab(a), q = toLab(b);
  return fromLab(p.map((v, i) => v + (q[i] - v) * t));
}

/** Spread colour stops into exactly `steps` flat tones. */
export function ramp(stops, steps) {
  if (stops.length === 1) return Array(steps).fill(stops[0]);
  return Array.from({ length: steps }, (_, i) => {
    const p = (steps === 1 ? 0 : i / (steps - 1)) * (stops.length - 1);
    const k = Math.min(stops.length - 2, Math.floor(p));
    return mix(stops[k], stops[k + 1], p - k);
  });
}

/* ---------- grid ------------------------------------------------------ */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class Grid {
  constructor(w, h, fill = null) {
    this.w = Math.max(1, Math.round(w));
    this.h = Math.max(1, Math.round(h));
    this.data = new Uint32Array(this.w * this.h);
    if (fill) this.data.fill(pack(fill));
  }

  set(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (c !== null && x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = pack(c);
    return this;
  }

  rect(x, y, w, h, c) {
    for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.set(Math.round(x) + i, Math.round(y) + j, c);
    return this;
  }

  /** One-pixel line with no doubled corners. */
  line(x0, y0, x1, y1, c) {
    [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }

  /** Filled ellipse. shade(nx, ny) may return a colour per pixel, nx and ny in -1..1. */
  disc(cx, cy, rx, c, ry = rx) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / (rx + 0.35), ny = (y - cy) / (ry + 0.35);
        if (nx * nx + ny * ny <= 1) this.set(x, y, typeof c === 'function' ? c(nx, ny, x, y) : c);
      }
    }
    return this;
  }

  ring(cx, cy, r, c, ry = r) {
    const n = Math.ceil(r * 8);
    for (let i = 0; i < n; i++) this.set(cx + Math.cos((i / n) * 2 * Math.PI) * r, cy + Math.sin((i / n) * 2 * Math.PI) * ry, c);
    return this;
  }

  /**
   * Draw ASCII art. `rows` is an array or a template string, `key` maps a
   * character to a colour; '.' and ' ' are transparent.
   * An unknown character throws, so typos show up immediately.
   */
  sprite(rows, key, x = 0, y = 0, { flip = false } = {}) {
    const art = parse(rows);
    const w = Math.max(...art.map((r) => r.length));
    art.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.' || ch === ' ') return;
      if (!(ch in key)) throw new Error(`Sprite uses "${ch}" but the key has no colour for it`);
      this.set(Math.round(x) + (flip ? w - 1 - i : i), Math.round(y) + j, key[ch]);
    }));
    return this;
  }

  copy(from) { this.data.set(from.data); return this; }
}

/** Template string or array -> array of rows, without blank first/last lines. */
export function parse(rows) {
  if (Array.isArray(rows)) return rows;
  const lines = rows.split('\n').map((l) => l.trimEnd());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines.at(-1).trim()) lines.pop();
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(pad));
}

export const spriteSize = (rows) => {
  const art = parse(rows);
  return { w: Math.max(...art.map((r) => r.length)), h: art.length };
};

/* ---------- scenery --------------------------------------------------- */

/**
 * Vertical gradient in flat tones.
 * dither: 'none'  hard bands            (clean daylight)
 *         'bayer' ordered checker blend (dusk, haze)
 *         'lines' alternating scanlines (night horizon)
 */
export function sky(g, { y0 = 0, y1 = g.h, stops, steps = 16, dither = 'none' }) {
  const tones = ramp(stops, steps);
  const span = Math.max(1, y1 - y0);
  for (let y = Math.max(0, Math.round(y0)); y < Math.min(g.h, y1); y++) {
    const p = ((y - y0) / span) * steps;
    const k = Math.min(steps - 1, Math.floor(p)), f = p - k;
    for (let x = 0; x < g.w; x++) {
      let up = false;
      if (dither === 'bayer') up = f > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
      else if (dither === 'lines') up = f > 0.5 && y % 2 === 0;
      g.set(x, y, tones[Math.min(steps - 1, k + (up ? 1 : 0))]);
    }
  }
}

/** Scattered single-pixel stars in two or three brightnesses. */
export function stars(g, { rng, y0 = 0, y1 = g.h, density = 0.004, colors }) {
  const n = Math.round(g.w * (y1 - y0) * density);
  for (let i = 0; i < n; i++) g.set(rng.int(0, g.w - 1), rng.int(y0, y1 - 1), rng.pick(colors));
}

/** Four-point star. colors run core -> tip. */
export function flare(g, x, y, colors) {
  const n = colors.length;
  for (let i = n - 1; i >= 0; i--) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x + dx * i, y + dy * i, colors[i]);
  if (n > 3) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.set(x + dx, y + dy, colors[Math.min(n - 1, 2)]);
}

/**
 * Cumulus cloud: a few domes make the outline, puffs fill it. Each puff is a
 * shaded disc with a smaller lit disc pushed toward the light, so shade
 * survives as crescents between puffs, the way a hand-drawn cloud is built.
 * colors: [light, middle, shade]. The light comes from the upper left.
 */
export function cumulus(g, { x, base, w, h, colors, rng }) {
  const domes = [{ u: rng.range(0.38, 0.6), r: 0.3, h: 1 }];
  for (let u = 0.12; u < 0.95; u += rng.range(0.13, 0.2)) domes.push({ u, r: rng.range(0.12, 0.2), h: rng.range(0.3, 0.72) * Math.sin(Math.PI * Math.min(0.9, Math.max(0.12, u))) });
  const crown = (u) => h * Math.max(0.1, ...domes.map((d) => (Math.abs(u - d.u) < d.r ? d.h * Math.sqrt(1 - ((u - d.u) / d.r) ** 2) : 0)));
  const size = Math.max(3, Math.min(h * 0.2, w * 0.12)), puffs = [];
  for (let u = 0.03; u < 0.98; u += (size * 0.9) / w) {
    const top = crown(u);
    for (let v = 0; v < top; v += size * 1.15) {
      const r = size * rng.range(0.55, 1.2) * (v ? 1 : 0.85);
      puffs.push({ x: x + (u + rng.range(-0.02, 0.02)) * w, y: base - top + v + r * 0.8 + rng.range(-0.2, 0.2) * size, r, deep: u + v / h / 2 + rng.range(-0.3, 0.3) });
    }
  }
  puffs.sort((p, q) => p.y - q.y);
  const draw = (cx, cy, r, c) => g.disc(Math.round(cx), Math.round(cy), Math.max(1, Math.round(r)), (nx, ny, px, py) => (py < base ? c : null));
  for (const p of puffs) draw(p.x, p.y, p.r, colors[1]);
  for (const p of puffs) {
    if (p.deep > 0.75) draw(p.x + p.r * 0.2, p.y + p.r * 0.2, p.r * 0.8, colors[2] ?? colors[1]);
    draw(p.x - p.r * 0.22, p.y - p.r * 0.28, p.r * (p.deep > 0.75 ? 0.6 : 0.78), colors[0]);
  }
}

/** Thin flat-bottomed streak of cloud. */
export function streak(g, { x, y, w, color, rng }) {
  let a = 0, b = w;
  for (let j = 0; j < 4 && b - a > 3; j++) {
    g.rect(x + a, y - j, b - a, 1, color);
    a += rng.int(1, Math.max(2, Math.round(w * 0.22)));
    b -= rng.int(1, Math.max(2, Math.round(w * 0.22)));
  }
}

/** Rolling silhouette filled down to `y1`. Returns the height of each column. */
export function ridge(g, { y, amp, scale = 40, color, rng, y1 = g.h, rough = 0.35 }) {
  const seed = rng() * 1000;
  const hash = (n) => { const s = Math.sin(n * 127.1 + seed) * 43758.5453; return s - Math.floor(s); };
  const noise = (v) => { const i = Math.floor(v), f = v - i, s = f * f * (3 - 2 * f); return hash(i) * (1 - s) + hash(i + 1) * s; };
  const top = [];
  for (let x = 0; x < g.w; x++) {
    const n = noise(x / scale) * (1 - rough) + noise((x / scale) * 3.7 + 50) * rough;
    const yy = Math.round(y - n * amp);
    top.push(yy);
    for (let j = yy; j < y1; j++) g.set(x, j, color);
  }
  return top;
}

/**
 * Conifer. style 'facet' gives clean lit tiers (storybook daylight),
 * 'feather' gives ragged horizontal boughs (backlit silhouette).
 * colors: facet [light, middle, dark, trunk], feather [body, fringe].
 */
export function conifer(g, { x, base, h, w = h * 0.55, colors, style = 'facet', rng }) {
  x = Math.round(x); base = Math.round(base);
  if (style === 'feather') {
    let jag = 0;
    for (let j = 0; j < h; j++) {
      const p = j / h;
      if (j % 2 === 0) jag = rng.range(-0.28, 0.3);
      const half = Math.max(0, Math.round((p ** 0.85) * (w / 2) * (1 + jag)));
      const y = base - h + j;
      if (colors[1] && j % 2 && p > 0.2) g.rect(x - half - rng.int(1, 4), y, 5, 1, colors[1]);
      g.rect(x - half, y, half * 2 + 1, 1, colors[0]);
    }
    return;
  }
  const trunk = Math.max(2, Math.round(h * 0.13));
  g.rect(x - Math.max(1, Math.round(w * 0.05)), base - trunk, Math.max(2, Math.round(w * 0.1)), trunk, colors[3]);
  const body = h - trunk, tiers = Math.max(3, Math.round(h / 11));
  for (let t = tiers - 1; t >= 0; t--) {
    const top = base - h + Math.round((t / tiers) * body * 0.82);
    const bottom = base - h + Math.round(((t + 1) / tiers) * body);
    const half = (w / 2) * ((t + 1) / tiers) ** 0.85;
    for (let y = top; y < bottom; y++) {
      const reach = Math.round(((y - top + 1) / (bottom - top)) * half);
      for (let i = -reach; i <= reach; i++) {
        const lit = i + (y - top) * 0.35;
        g.set(x + i, y, lit < -reach * 0.15 ? colors[0] : lit < reach * 0.75 ? colors[1] : colors[2]);
      }
    }
    if (t < tiers - 1) for (let i = -Math.round(half * 0.55); i <= half * 0.6; i++) if ((i + bottom) % 2) g.set(x + i, bottom, colors[2]);
  }
}

/** Flat water with sparse horizontal glints that get longer toward the viewer. */
export function water(g, { y0, y1, stops, glint, rng, density = 0.02 }) {
  sky(g, { y0, y1, stops, steps: Math.min(6, Math.max(2, Math.round((y1 - y0) / 3))) });
  if (glint) for (let i = 0; i < g.w * (y1 - y0) * density; i++) {
    const y = rng.int(y0 + 1, y1 - 1);
    g.rect(rng.int(0, g.w), y, 1 + Math.round(((y - y0) / (y1 - y0)) * rng.range(1, 5)), 1, glint);
  }
}

/**
 * Ground edge. kind: 'zigzag' (pinked hem), 'grass' (uneven blades), 'flat'.
 * Everything from the edge down to y1 is filled.
 */
export function ground(g, { y, y1 = g.h, color, lip, kind = 'flat', rng, size = 5 }) {
  for (let x = 0; x < g.w; x++) {
    let d = 0;
    if (kind === 'zigzag') { const p = x % (size * 2); d = -Math.round(p < size ? p : size * 2 - p); }
    if (kind === 'grass') d = -(rng() < 0.35 ? rng.int(1, size) : 0);
    for (let j = Math.round(y) + d; j < y1; j++) g.set(x, j, color);
    if (lip) g.set(x, Math.round(y) + d, lip);
  }
}

/* ---------- showing it ------------------------------------------------ */

/**
 * Paint a scene on a canvas and keep it painted.
 *
 *   scene = { paint(g, ctx), animate?(g, ctx, tick) }
 *   ctx   = { rng, w, h, calm }
 *
 * paint() runs on load and resize. animate() runs `fps` times a second on a
 * fresh copy of the painted grid, so it only draws what moves. Motion stops
 * offscreen, in hidden tabs and under prefers-reduced-motion.
 */
export function mount(canvas, scene, { unit = 4, seed = 1, fps = 8, motion = true } = {}) {
  const c2d = canvas.getContext('2d');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let base, live, ctx, image, timer = 0, tick = 0, visible = true, last = '';

  function show(g) {
    new Uint32Array(image.data.buffer).set(g.data);
    c2d.putImageData(image, 0, 0);
  }

  function paint() {
    // Snap to device pixels so 125% and 150% displays still get even squares.
    const dpr = window.devicePixelRatio || 1;
    const u = Math.max(1, Math.round(unit * dpr)) / dpr;
    const box = canvas.parentElement.getBoundingClientRect();
    const w = Math.ceil(box.width / u), h = Math.ceil(box.height / u);
    if (!w || !h || last === `${w}x${h}@${u}`) return;
    last = `${w}x${h}@${u}`;
    canvas.width = w; canvas.height = h;
    canvas.style.width = `${w * u}px`; canvas.style.height = `${h * u}px`;
    image = c2d.createImageData(w, h);
    ctx = { rng: random(seed), w, h };
    base = new Grid(w, h); live = new Grid(w, h);
    scene.paint(base, ctx);
    frame();
  }

  function frame() {
    if (!base) return;
    live.copy(base);
    scene.animate?.(live, ctx, tick);
    show(live);
  }

  function run() {
    clearInterval(timer);
    timer = 0;
    if (motion && scene.animate && visible && !document.hidden && !quiet.matches) {
      timer = setInterval(() => { tick++; frame(); }, 1000 / fps);
    }
  }

  const size = new ResizeObserver(paint);
  size.observe(canvas.parentElement);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); });
  seen.observe(canvas);
  document.addEventListener('visibilitychange', run);
  quiet.addEventListener('change', run);
  paint(); run();

  return () => {
    clearInterval(timer); size.disconnect(); seen.disconnect();
    document.removeEventListener('visibilitychange', run);
    quiet.removeEventListener('change', run);
  };
}

const snaps = new WeakMap();
const SNAP = '[data-snap], .px :is(h1, h2, h3, h4, p, li, dt, dd, th, td, label, legend, a, button), .px-tag';

/**
 * Nudge text onto whole pixels. Centred text and table columns often start at
 * x.5, which blurs every vertical stroke of a pixel font. Only elements that
 * are off the grid are touched. Runs again on resize. Call it again after
 * adding content; repeat calls do not pile up listeners.
 */
export function snap(selector = SNAP, root = document) {
  const known = snaps.get(root) ?? snaps.set(root, new Map()).get(root);
  if (known.has(selector)) { known.get(selector)(); return known.get(selector); }
  const range = document.createRange();
  const go = () => {
    const dpr = window.devicePixelRatio || 1, off = (v) => (Math.floor(v * dpr + 0.01) - v * dpr) / dpr; // never right: that could widen the page
    const list = [...root.querySelectorAll(selector)];
    list.forEach((el) => { el.style.translate = ''; });
    for (const el of list) {
      range.selectNodeContents(el);
      const r = [...range.getClientRects()].find((b) => b.width) ?? el.getBoundingClientRect();
      const x = off(r.left + scrollX), y = off(r.top + scrollY);
      if (Math.abs(x) > 0.01 || Math.abs(y) > 0.01) el.style.translate = `${x}px ${y}px`;
    }
  };
  known.set(selector, go);
  go();
  document.fonts?.ready.then(go);
  document.fonts?.addEventListener('loadingdone', go); // fonts can start loading after this runs
  addEventListener('resize', go);
  return go;
}
