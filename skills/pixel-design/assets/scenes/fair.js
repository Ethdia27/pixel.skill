// Fair: everything sits in warm mid-tones, a ghosted backdrop, two trees as a frame, orange kept rare.
import { mix, sky, streak, conifer, ground } from '../pixel.js';

export const palette = {
  paper: '#e4dac8', haze: '#d3c8b6', ghost: '#c6bba8', cloud: '#fbf6e9',
  leaf: '#a9b27c', leafMid: '#939d69', leafDark: '#7d8a5b', lime: '#dbe36a',
  bark: '#6f5b47', soil: '#57483a', orange: '#d9791a', ink: '#46392d',
};

const BADGER = `
  ......kkk..........kkk......
  .....kwwwk........kwwwk.....
  .....kwkkkkwwwwwwkkkkwk.....
  ......kkkkwwwwwwwwkkkk......
  .....wwkkkkwwwwwwkkkkww.....
  ....wwwkkkkwwwwwwkkkkwww....
  ....wwwkkkkwwwwwwkkkkwww....
  ....wwwkekkwwwwwwkkekwww....
  ....wwwkkkkwwwwwwkkkkwww....
  ....Wwwwkkkwwwwwwkkkwwww....
  .....Wwwwkkwwnnwwkkwwww.....
  ......WWwwwwwnnwwwwwWW......
  ........WWWWwwwwWWWW........
  .....oooooooooooooooooo.....
  ....gOOooooooooooooooOOg....
  ...gggggOOOOOOOOOoooggGGg...
  ..gggggggggggggggoooggGGGg..
  ..ggggggggggggggggooOgGGGg..
  .gggggkkkggggggkkkooOgGGGGg.
  .gggggkkkkaaaakkkkoOOgGGGGg.
  .gggggGkkaAaaaakkGOOggGGGGg.
  .GggggGggaaaaaaggGgggGGGGGg.
  .GGgggggggaaaaggggggGGGGGG..
  ..GGGgggggggggggggGGGGGGG...
  ...kkkkkkGGGGGGGGkkkkkk.....
  ...kkkkkkk......kkkkkkk.....
`;
const BADGER_KEY = {
  k: '#463c33', w: '#f7f0df', e: '#ffffff', W: '#d9ceb8', n: '#2f2620', g: '#8b7c69', G: '#73644f',
  o: palette.orange, O: '#b05d10', a: '#c98a3c', A: '#7a5220',
};

const BIRD = `
  ...ww....
  .owewww..
  ..wwwwwww
  ..wwwwww.
  ...www...
  ....o....
`;

function lantern(g, x, y, color, lit) {
  g.set(x, y, palette.ink).rect(x - 1, y + 1, 3, 1, palette.bark);
  g.rect(x - 2, y + 2, 5, 5, color).rect(x - 1, y + 7, 3, 1, palette.bark);
  g.rect(x + 1, y + 2, 2, 5, mix(color, palette.bark, 0.25)).rect(x - 1, y + 3, 1, 2, lit);
}

function cord(g, x0, y0, x1, y1, sag, hang) {
  const n = Math.abs(x1 - x0);
  for (let i = 0; i <= n; i++) {
    const p = i / n, x = x0 + (x1 - x0) * p, y = Math.round(y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * sag);
    g.set(x, y, palette.bark);
    if (i % 17 === 9) hang(Math.round(x), y + 1, Math.floor(i / 17));
  }
}

function stall(g, x, base) {
  g.rect(x + 2, base - 24, 2, 24, palette.bark).rect(x + 36, base - 24, 2, 24, palette.bark);
  g.rect(x + 4, base - 22, 32, 14, '#8b7c69').rect(x + 4, base - 22, 32, 4, '#73644f');
  for (let i = 0; i < 40; i++) {
    const c = Math.floor(i / 5) % 2 ? palette.cloud : palette.orange;
    g.rect(x + i, base - 31, 1, 8, c);
    if (i % 5 > 0 && i % 5 < 4) g.set(x + i, base - 23, c);
    g.set(x + i, base - 31, mix(c, '#ffffff', 0.25));
  }
  g.rect(x + 1, base - 10, 38, 10, '#a5835a').rect(x + 1, base - 10, 38, 2, '#c9a878');
  for (let i = 0; i < 5; i++) g.rect(x + 8 * i + 1, base - 8, 1, 8, '#8a6b47');
  // Goods: jars, loaves, apples.
  for (let i = 0; i < 3; i++) g.rect(x + 5 + i * 5, base - 14, 4, 4, palette.leafMid).rect(x + 5 + i * 5, base - 15, 4, 1, palette.cloud);
  for (let i = 0; i < 4; i++) g.disc(x + 23 + i * 4, base - 12, 1.5, i % 2 ? palette.lime : palette.orange);
}

const layout = ({ w, h }) => ({ floor: Math.round(h * 0.78), mill: { x: Math.round(w * 0.5 + Math.min(46, w * 0.18)), y: Math.round(h * 0.55), r: Math.round(Math.min(h * 0.16, w * 0.18)) } });

export default {
  paint(g, ctx) {
    const { rng, w, h } = ctx, { floor, mill: m } = layout(ctx);
    sky(g, { y1: floor, stops: [palette.paper, palette.paper, palette.haze], steps: 5, dither: 'bayer' });
    const clouds = w < 150 ? [[0.74, 0.2, 0.2]] : [[0.2, 0.12, 0.16], [0.74, 0.2, 0.2], [0.24, 0.36, 0.1]];
    for (const [x, y, s] of clouds) streak(g, { x: Math.round(w * x), y: Math.round(h * y), w: Math.round(w * s), color: palette.cloud, rng });

    // Ghost layer: windmill body, big tops, fence. One tone, barely darker than the sky.
    for (let y = m.y; y < floor; y++) {
      const half = 6 + Math.round((y - m.y) * 0.16);
      g.rect(m.x - half, y, half * 2 + 1, 1, palette.ghost);
    }
    g.disc(m.x, m.y - 1, 7, palette.ghost);
    for (const [cx, half, top] of [[w * 0.3, 26, 40], [w * 0.8, 32, 30]]) {
      for (let y = 0; y < top; y++) {
        const p = y / top, r = p < 0.55 ? (p / 0.55) ** 1.5 * half : half * 0.92;
        for (let i = -Math.round(r); i <= r; i++) g.set(cx + i, floor - top + y, Math.abs(Math.floor((i / Math.max(r, 1)) * 3.5)) % 2 ? '#cdc2af' : palette.ghost);
      }
      g.rect(cx, floor - top - 5, 1, 6, palette.ghost).rect(cx + 1, floor - top - 5, 4, 2, palette.ghost);
    }
    g.rect(0, floor - 9, w, 2, '#b7ab98').rect(0, floor - 5, w, 2, '#b7ab98');
    for (let x = 3; x < w; x += 9) g.rect(x, floor - 11, 2, 11, '#b7ab98');

    g.rect(0, floor, w, h, palette.leafMid).rect(0, floor, w, 1, palette.leaf);
    const bush = (x, r) => g.disc(x, floor + 1, r, (nx, ny, X, Y) => (Y > floor + 2 ? null : nx + ny < -0.7 ? palette.leaf : palette.leafDark), r * 0.7);
    bush(w * 0.2, 9); bush(w * 0.26, 6); bush(w * 0.88, 10);

    const tall = Math.round(Math.min(h * 0.62, w * 0.95)), leaves = [palette.leaf, palette.leafMid, palette.leafDark, palette.bark];
    const edge = Math.max(4, Math.round(w * 0.06));
    for (const [x, s] of [[edge, 1], [w - edge, 1.06], [edge + w * 0.11, 0.6], [w - edge - w * 0.1, 0.55]]) {
      const t = tall * s, W = t * 0.62;
      if (w < 150 && s < 1) continue;
      conifer(g, { x, base: floor + 3, h: t, w: W, colors: leaves, rng });
      for (let i = 0; i < 7; i++) {
        const p = rng.range(0.35, 0.85), X = Math.round(x + rng.range(-1, 1) * p * W * 0.3), Y = Math.round(floor - t + p * t);
        if (i % 3) g.set(X, Y, palette.lime).set(X - 1, Y, palette.lime).set(X + 1, Y, palette.lime).set(X, Y - 1, palette.lime).set(X, Y + 1, palette.lime);
        else g.rect(X, Y, 2, 2, palette.orange);
      }
    }
    const tones = [palette.orange, palette.lime, palette.leafMid];
    cord(g, 0, 4, w * 0.3, -6, 9, (x, y, i) => lantern(g, x, y, tones[i % 3], palette.cloud));
    cord(g, w - 1, 4, w * 0.7, -6, 9, (x, y, i) => lantern(g, x, y, tones[i % 3], palette.cloud));

    if (w > 170) stall(g, Math.round(w * 0.66), floor + 4);
    const bx = Math.round(w * 0.4) - 14;
    g.rect(bx - 1, floor + 9, 28, 2, palette.leafDark);
    g.sprite(BADGER, BADGER_KEY, bx, floor - 16);

    for (let i = 0; i < w * 0.22; i++) {
      const x = rng.int(0, w), y = rng.int(floor + 6, h - 14);
      if (i % 4 === 0) g.set(x, y - 1, palette.lime).set(x - 1, y, palette.lime).set(x + 1, y, palette.lime).set(x, y + 1, palette.lime).set(x, y, palette.cloud);
      else g.rect(x, y, 2, 1, i % 2 ? palette.leaf : palette.leafDark);
    }
    ground(g, { y: h - 5, color: palette.soil, lip: palette.leafDark, kind: 'zigzag', size: 5, rng });
  },

  animate(g, ctx, tick) {
    const { w } = ctx, { floor, mill: m } = layout(ctx);
    // Sails turn in 32 positions.
    const a0 = ((Math.floor(tick / 2) % 32) / 32) * (Math.PI / 2);
    for (let s = 0; s < 4; s++) {
      const a = a0 + (s * Math.PI) / 2, cx = Math.cos(a), sy = Math.sin(a);
      for (let r = 2; r < m.r; r++) for (let q = 0; q < (r > m.r * 0.25 ? 5 : 1); q++) {
        if (q && q < 4 && r % 4) continue;
        g.set(m.x + cx * r - sy * q, m.y + sy * r + cx * q, '#b9ad9a');
      }
    }
    g.disc(m.x, m.y, 1.5, '#a89c88');
    const hop = tick % 40 < 2 ? 1 : 0;
    g.sprite(BIRD, { w: '#ffffff', e: palette.ink, o: palette.orange }, Math.round(w * 0.4) - 5, floor - 21 - hop, { flip: tick % 80 > 40 });
  },
};
