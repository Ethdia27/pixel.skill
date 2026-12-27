// Dusk: one lit window against a hazy gradient. Ridges step toward the sky colour with distance.
import { mix, sky, ridge, conifer } from '../pixel.js';

export const palette = {
  high: '#0f9db4', mid: '#4fb0ae', low: '#93bcab', haze: '#b4cbb0',
  ridge: '#7fb0a4', near: '#3f7069', fringe: '#1c4a43', ink: '#04201c', deep: '#02140f',
  text: '#e4faf3', lamp: '#ffd77a', lampHot: '#fff4cf',
};

const TOWER = `
  ..............f.............
  ..............f.............
  .............rrr............
  ..........rrrrrrrrr.........
  .......rrrrrrrrrrrrrrr......
  ....RRRRRRRRRRRRRRRRRRRRR...
  .....kkkkkkkkkkkkkkkkkkk....
  .....kyyykyyykyyykgggkgk....
  .....kyYykyYykyyykgggkgk....
  .....kyYykyYykyyykgggkgk....
  .....kyyykyyykyyykgggkgk....
  .....kkkkkkkkkkkkkkkkkkk....
  ..k.kkkkkkkkkkkkkkkkkkkkk.k.
  ..kkkkkkkkkkkkkkkkkkkkkkkkk.
  ..k.k.k.k.k.k.k.k.k.k.k.k.k.
  ..kkkkkkkkkkkkkkkkkkkkkkkkk.
  ......kk.............kk.....
  ......kkk...........kkk.....
  ......kk.kk.......kk.kk.....
  ......kk...kk...kk...kk.....
  .....kk......kkk......kk....
  .....kk.....kk.kk.....kk....
  .....kk...kk.....kk...kk....
  .....kk.kk.........kk.kk....
  ....kkkkkkkkkkkkkkkkkkkkk...
  ....kk.kk...........kk.kk...
  ....kk...kk.......kk...kk...
  ....kk.....kk...kk.....kk...
  ...kk........kkk........kk..
  ...kk......kk...kk......kk..
  ...kk....kk.......kk....kk..
  ...kk..kk...........kk..kk..
  ..kkkkkkkkkkkkkkkkkkkkkkkkk.
  ..kkkk.................kkkk.
  ..kk..kk.............kk..kk.
  ..kk....kk.........kk....kk.
  .kk.......kk.....kk.......kk
  .kk.........kk.kk.........kk
  .kk..........kkk..........kk
  .kk........kk...kk........kk
  .kk......kk.......kk......kk
  .kk....kk...........kk....kk
  .kk..kk...............kk..kk
  .kkkkkkkkkkkkkkkkkkkkkkkkkkk
`;

const layout = ({ w, h }) => ({ floor: Math.round(h * 0.8), tower: Math.round(w * (w < 150 ? 0.74 : 0.68)) - 14, rise: Math.round(h * 0.11) });

export default {
  paint(g, ctx) {
    const { rng, w, h } = ctx, { floor, tower, rise } = layout(ctx);
    sky(g, { y1: floor, stops: [palette.high, palette.mid, palette.low, palette.haze], steps: 20, dither: 'bayer' });
    // A pale sun, already half in the haze.
    g.disc(w * (w < 150 ? 0.24 : 0.44), h * 0.42, Math.min(13, h * 0.09), (nx, ny, x, y) => (ny > 0.45 && (x + y) % 2 ? null : '#dcebc4'));
    ridge(g, { y: h * 0.64, amp: h * 0.13, scale: w * 0.28, color: mix(palette.low, palette.ridge, 0.45), rng });
    ridge(g, { y: h * 0.7, amp: h * 0.13, scale: w * 0.2, color: palette.ridge, rng });
    ridge(g, { y: h * 0.76, amp: h * 0.11, scale: w * 0.15, color: mix(palette.ridge, palette.near, 0.55), rng });
    const line = ridge(g, { y: floor + 2, amp: h * 0.1, scale: w * 0.18, color: palette.near, rng, rough: 0.5 });
    for (let x = 2; x < w; x += rng.int(3, 7)) conifer(g, { x, base: line[x] + 3, h: rng.int(6, 13), w: 6, style: 'feather', colors: [palette.near], rng });

    g.sprite(TOWER, {
      f: palette.ink, r: '#123d37', R: palette.ink, k: palette.ink, g: '#2f5f58', y: palette.lamp, Y: palette.lampHot,
    }, tower, floor - 42 - rise);
    // The tower stands clear of the trees on its own hill.
    for (let x = tower - 46; x < tower + 74; x++) {
      const p = 1 - Math.min(1, Math.abs(x - tower - 14) / 60);
      g.rect(x, floor - rise * p * p * (3 - 2 * p), 1, h, palette.ink);
    }

    const near = ridge(g, { y: floor + 6, amp: h * 0.06, scale: w * 0.12, color: palette.ink, rng, rough: 0.7 });
    for (let x = 0; x < w; x += rng.int(5, 15)) {
      const gap = Math.abs(x - tower - 14);
      const tall = gap < 34 ? rng.int(6, 11) : rng.int(Math.round(h * 0.12), Math.round(h * 0.29));
      conifer(g, { x, base: near[x] + 5, h: tall, w: tall * 0.55, style: 'feather', colors: [palette.ink, palette.fringe], rng });
    }
    g.rect(0, floor + 7, w, h, palette.ink);
  },

  animate(g, ctx, tick) {
    const { w, h } = ctx, { floor, tower, rise } = layout(ctx);
    if (tick % 24 > 11) g.rect(tower + 14, floor - 43 - rise, 1, 1, '#ff7a4d');
    // Geese in a loose V, wings on two frames.
    const x0 = w + 20 - (Math.floor(tick / 2) % (w + 60)), y0 = Math.round(h * 0.2);
    [[0, 0], [6, 3], [12, 6], [7, -3], [14, -5], [19, 8]].forEach(([dx, dy], i) => {
      const x = x0 + dx, y = y0 + dy, up = (Math.floor(tick / 3) + i) % 2;
      g.rect(x, y, 3, 1, palette.ink).set(x - 1, y + (up ? -1 : 1), palette.ink).set(x + 3, y + (up ? -1 : 1), palette.ink);
    });
  },
};
