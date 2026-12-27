// Night: navy sky in scanlines, a planet that loses its dark edge, black ground for the title.
import { ramp, sky, stars, flare, ridge } from '../pixel.js';

export const palette = {
  void: '#02040f', deep: '#050b2e', navy: '#0a1a63', glow: '#1230a8',
  blue: '#1f6fd6', sky: '#6db4ff', white: '#f4f9ff',
  gold: '#ffd23f', magenta: '#ff4f9a', green: '#6be24a', red: '#ff3b2f', ink: '#010208',
};

const OPERATOR = `
  ..kkkkkkkkk..
  .khhhhhhhhhk.
  khhHHhhhhhhhk
  khhhhhhhhhhhk
  rhhshhssshhhr
  rhssssssssshr
  rhsesssessssr
  .ssesssesssS.
  .ssssssssssS.
  ..sssmmsssS..
  ....sssSS....
  ..yyyyyyyyy..
  .yyyyyyyyyyY.
  .yyYyyyyyYyY.
  .ssYyyyyyYss.
  .ssYyyyyyYss.
  ..bbbbbbbbb..
  .bbbbbbbbbbB.
  .bbbB...bbbB.
  .bbbB...bbbB.
  .kkkk...kkkk.
`;
const OPERATOR_KEY = {
  k: '#1b2350', h: '#8a3b4a', H: '#b0545c', r: '#ff3b2f', s: '#f2b48c', S: '#c97f6a', e: '#2a1430', m: '#a8483f',
  y: '#f7e79a', Y: '#cbb45a', b: '#2f5fc4', B: '#1c3a8c',
};

const RADIO = `
  ........l...
  ........l...
  .......l....
  gggggggggggg
  gwwwwggyygrg
  gwkkwgggggGg
  gwkkwgGGGGGg
  gwwwwggggggg
  GGGGGGGGGGGG
`;
const RADIO_KEY = { g: '#5e6f8f', G: '#38456a', w: '#b8c7dd', k: '#1b2350', y: '#ffd23f', r: '#ff3b2f', l: '#8ea2c4' };

const SATELLITE = `
  bbb..w..bbb
  bBbwwWwwbBb
  bbb..w..bbb
`;

function dish(g, x, y, r) {
  const d = [-0.62, -0.785];
  for (let j = -r - 2; j <= r + 2; j++) for (let i = -r - 2; i <= r + 2; i++) {
    const a = i * d[0] + j * d[1], b = -i * d[1] + j * d[0];
    const back = (b / r) ** 2 + (a / (r * 0.5)) ** 2 <= 1 && a <= 0;
    const face = (b / r) ** 2 + (a / (r * 0.24)) ** 2 <= 1;
    if (back) g.set(x + i, y + j, b < -r * 0.2 ? '#8ea2c4' : b < r * 0.45 ? '#5e6f8f' : '#38456a');
    if (face) g.set(x + i, y + j, b < r * 0.1 ? '#26345c' : '#3d5288');
    if ((b / r) ** 2 + (a / (r * 0.24)) ** 2 <= 1.02 && (b / (r - 1)) ** 2 + (a / (r * 0.24 - 1)) ** 2 > 1 && a >= -1) g.set(x + i, y + j, '#c9d8f0');
  }
  g.line(x, y, x + d[0] * r * 0.8, y + d[1] * r * 0.8, '#c9d8f0');
  g.rect(x + d[0] * r * 0.8 - 1, y + d[1] * r * 0.8 - 1, 2, 2, palette.red);
}

const layout = ({ w, h }) => ({
  floor: Math.round(h * 0.7),
  planet: { x: Math.round(w * (w < 150 ? 0.54 : 0.76)), y: Math.round(h * 0.26), r: Math.round(Math.min(w * 0.2, h * 0.25)) },
  desk: Math.round(Math.max(w * 0.2, 34)),
});

export default {
  paint(g, ctx) {
    const { rng, w, h } = ctx, { floor, planet: p, desk } = layout(ctx);
    sky(g, { y1: floor, stops: [palette.void, palette.void, palette.deep, palette.navy, palette.glow], steps: 18, dither: 'lines' });
    stars(g, { rng, y1: floor - 12, density: 0.0035, colors: ['#2b3f8f', '#2b3f8f', '#7f9be6', palette.white] });

    // Planet: lit limb, three blues, and a night side that is simply not drawn.
    const bands = ramp(['#0b2a7a', palette.blue, '#3f90ee'], 5);
    g.disc(p.x, p.y, p.r, (nx, ny, x, y) => {
      // Light from the upper left, on a sphere, so the terminator curves.
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lit = -nx * 0.72 - ny * 0.42 + nz * 0.42;
      if (nz < 0.3 && lit > 0.72) return palette.white;
      if (lit < -0.06) return null;
      if (lit < 0.06) return (x + y) % 2 ? null : bands[0];
      const belt = Math.sin((ny + nx * 0.22) * 12 + Math.sin(nx * 3) * 0.6) > 0.5;
      return bands[Math.min(4, (lit > 0.2) + (lit > 0.45) + (lit > 0.75) + belt)];
    });
    // Ring passes in front below the centre and behind above it.
    for (let r = 1.42; r < 1.72; r += 0.4 / p.r) {
      const n = Math.ceil(p.r * 16);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, x = Math.cos(a) * p.r * r, y = Math.sin(a) * p.r * r * 0.2;
        const X = p.x + x, Y = p.y + y + x * -0.22;
        const inside = (X - p.x) ** 2 + (Y - p.y) ** 2 < (p.r + 1) ** 2;
        if (inside && y < 0) continue;
        g.set(X, Y, x < -p.r * 0.3 ? '#a9d2ff' : x < p.r * 0.7 ? '#4d8fe0' : '#1a3f94');
      }
    }

    flare(g, w * 0.1, h * 0.14, ['#fff7c2', palette.gold, '#b8891a', '#5c4414', '#2a2214']);
    flare(g, w * 0.44, h * 0.1, ['#ffe3f0', palette.magenta, '#a12a6b', '#4d1a4a']);
    flare(g, w * 0.94, h * 0.55, ['#eaffd9', palette.green, '#2f8f3a', '#154a30']);

    ridge(g, { y: floor + 3, amp: h * 0.1, scale: w * 0.16, color: '#060c30', rng });
    ridge(g, { y: floor + 5, amp: 5, scale: 26, color: palette.ink, rng, rough: 0.6 });
    g.rect(0, floor + 4, w, h, palette.ink);

    // Station: dish, lit hut, operator and set.
    const dx = desk + 34, r = Math.max(11, Math.round(h * 0.11));
    g.rect(dx - 1, floor - r, 3, r + 6, '#38456a').rect(dx - 5, floor + 1, 11, 4, '#26345c');
    dish(g, dx, floor - r - 2, r);
    g.rect(desk - 26, floor + 2, 50, 2, '#1b2350');
    g.sprite(OPERATOR, OPERATOR_KEY, desk - 18, floor - 19);
    g.rect(desk, floor - 4, 16, 6, '#26345c').rect(desk, floor - 4, 16, 1, '#38456a');
    g.sprite(RADIO, RADIO_KEY, desk + 2, floor - 13);
  },

  animate(g, ctx, tick) {
    const { w, h } = ctx, { desk, floor } = layout(ctx);
    const r = Math.max(11, Math.round(h * 0.11)), dx = desk + 34;
    // Signal arcs climb out of the dish one step at a time.
    const step = Math.floor(tick / 3) % 6;
    for (let k = 0; k < 3; k++) if (step > k) {
      const R = r + 4 + k * 5;
      for (let a = -2.62; a < -1.82; a += 0.5 / R) g.set(dx + Math.cos(a) * R, floor - r - 2 + Math.sin(a) * R, k === 2 ? '#1f6fd6' : '#6db4ff');
    }
    const x = (Math.floor(tick / 2) + Math.round(w * 0.3)) % (w + 24) - 12;
    g.sprite(SATELLITE, { b: '#1f6fd6', B: '#6db4ff', w: '#c9d8f0', W: tick % 8 < 2 ? palette.red : '#f4f9ff' }, x, Math.round(h * 0.4 - (x / w) * h * 0.12));
    for (let i = 0; i < 7; i++) if ((tick + i * 5) % 16 < 3) g.set((i * 53 + 17) % w, (i * 31 + 9) % Math.round(h * 0.5), palette.white);
  },
};
