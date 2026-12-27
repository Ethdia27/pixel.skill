// A street at five in the morning. One lit window; everything else stays plum.
import { mix, sky, stars } from '../../skills/pixel-design/assets/pixel.js';

const P = {
  top: '#1c1636', mid: '#4a2b5e', low: '#c25d6a', dawn: '#f3a872',
  far: '#6d3a62', wall: '#2c2142', wallLit: '#3a2b52', roof: '#1a1430', road: '#140f26', kerb: '#33264a',
  glow: '#ffd98a', hot: '#fff1c9', wood: '#7a3f35', woodDark: '#53282b', crust: '#c9783a', crustLit: '#eeb068', ink: '#140f26',
};

const BAKER = `
  ...wwwwww...
  ..wwwwwwww..
  ..wwwwwwww..
  ...wWWWWw...
  ...hssssh...
  ...sessse...
  ...sssssS...
  ....sSSs....
  ..aawwwwaa..
  .aaawwwwaaa.
  .aa.wwww.aa.
  .ss.wwww.ss.
`;
const CAT = `
  .k...k.......
  .kk.kk.......
  .kkkkk.......
  .ykkyk.....kk
  .kkkkkk.....k
  ..kkkkkkkk..k
  ..kkkkkkkkk.k
  ..kkkkkkkkkkk
  ..kkkkkkkkkk.
`;
const LOAF = `
  ..lllll..
  .lcllclc.
  lccccccco
  .ooooooo.
`;

const layout = ({ w, h }) => {
  const road = Math.round(h * 0.86), width = Math.min(112, w - 14);
  return { road, shop: { x: Math.round(w * (w < 150 ? 0.5 : 0.66) - width / 2), w: width, h: 74 } };
};

function house(g, x, w, h, road, lit) {
  g.rect(x, road - h, w, h, P.wall).rect(x, road - h, 2, h, P.wallLit);
  g.rect(x - 2, road - h - 3, w + 4, 3, P.roof);
  g.rect(x + w - 13, road - h - 13, 7, 10, P.roof).rect(x + w - 14, road - h - 14, 9, 2, P.wall);
  for (let y = road - h + 9; y < road - 20; y += 18) for (let i = x + 7; i < x + w - 9; i += 15) {
    const on = lit && y < road - h + 12 && i < x + 10;
    g.rect(i, y, 7, 10, on ? P.glow : P.roof).rect(i + 3, y, 1, 10, P.wall).rect(i - 1, y + 10, 9, 1, P.wallLit);
  }
}

export default {
  paint(g, ctx) {
    const { rng, w, h } = ctx, { road, shop: s } = layout(ctx);
    sky(g, { y1: road, stops: [P.top, P.top, P.mid, P.low, P.dawn], steps: 18, dither: 'bayer' });
    stars(g, { rng, y1: Math.round(h * 0.34), density: 0.002, colors: [mix(P.top, P.hot, 0.35), P.hot] });

    // Far roofs, one tone, close to the sky behind them.
    for (let x = -6; x < w;) {
      const W = rng.int(16, 34), H = rng.int(24, 52);
      g.rect(x, road - H, W, H, P.far);
      if (rng() < 0.6) for (let i = 0; i < W / 2; i++) g.rect(x + i, road - H - i * 0.5, W - i * 2, 1, P.far);
      else g.rect(x + 4, road - H - 6, 4, 6, P.far);
      x += W;
    }
    for (let x = -10, i = 0; x < w; i++) {
      const W = [44, 38, 52][i % 3];
      if (x + W < s.x + 4 || x > s.x + s.w - 4) house(g, x, W, [42, 34, 50][i % 3], road, i % 3 === 1);
      x += W;
    }

    // The shop: wall, sign board, window full of bread, door.
    const top = road - s.h;
    g.rect(s.x, top, s.w, s.h, P.woodDark).rect(s.x, top, s.w, 2, P.wood).rect(s.x - 3, top - 4, s.w + 6, 4, P.roof);
    g.rect(s.x + 5, top + 6, s.w - 10, 13, P.roof).rect(s.x + 5, top + 6, s.w - 10, 1, P.wood);
    for (let i = 0; i < 3; i++) g.sprite(LOAF, { l: P.crustLit, c: P.crust, o: P.wood }, s.x + s.w / 2 - 18 + i * 14, top + 11);
    const win = { x: s.x + 7, y: top + 24, w: s.w - 38, h: 34 };
    g.rect(win.x - 2, win.y - 2, win.w + 4, win.h + 4, P.wood).rect(win.x, win.y, win.w, win.h, P.glow).rect(win.x, win.y, win.w, 10, P.hot);
    g.sprite(BAKER, { w: '#fffaf0', W: '#e6d3bd', h: '#53282b', s: '#d99a72', S: '#b8744f', e: P.ink, a: '#d8c1ae' }, win.x + win.w - 24, win.y + 11);
    g.rect(win.x, win.y + 23, win.w, 2, P.wood).rect(win.x, win.y + 32, win.w, 2, P.wood);
    for (let i = 0; i < Math.floor(win.w / 11); i++) g.sprite(LOAF, { l: P.crustLit, c: P.crust, o: P.wood }, win.x + 1 + i * 11, win.y + 28);
    const awn = win.y - 5;
    for (let i = -3; i < win.w + 5; i++) {
      const c = Math.floor((i + 3) / 6) % 2 ? P.hot : P.low;
      g.rect(win.x + i, awn, 1, 7, c);
      if ((i + 3) % 6 > 0 && (i + 3) % 6 < 5) g.set(win.x + i, awn + 7, c);
    }
    const door = s.x + s.w - 25;
    g.rect(door - 1, top + 23, 20, s.h - 23, P.wood).rect(door + 1, top + 25, 16, s.h - 25, P.woodDark).rect(door + 4, top + 28, 10, 17, P.glow).rect(door + 8, top + 28, 1, 17, P.wood).rect(door + 14, top + 50, 2, 2, P.crustLit);

    // Kerb, road, and light spilling out as dither, not as transparency.
    g.rect(0, road, w, 4, P.kerb).rect(0, road + 4, w, h, P.road);
    for (let y = road; y < h; y++) {
      const d = y - road, a = win.x - d, b = win.x + win.w + d;
      for (let x = a; x < b; x++) if ((x + y) % 2 === 0 && d < 5 + 13 * (1 - Math.abs((x - (a + b) / 2) / ((b - a) / 2)) ** 3)) g.set(x, y, d < 4 ? P.crustLit : P.wood);
    }
    g.sprite(CAT, { k: P.ink, y: P.glow }, Math.max(2, s.x - 22), road - 7);
  },

  animate(g, ctx, tick) {
    const { shop: s, road } = layout(ctx);
    // Chimney smoke: puffs climb two cells at a time and shrink.
    const x = s.x + s.w - 14, y = road - s.h - 14;
    g.rect(x - 3, y, 8, 11, P.roof).rect(x - 4, y - 1, 10, 2, P.wall);
    for (let i = 0; i < 4; i++) {
      const p = (Math.floor(tick / 3) + i * 4) % 16;
      g.disc(x + 1 + Math.round(p * 0.5) + (p % 4 > 1 ? 1 : 0), y - 5 - p * 1.6, Math.max(1, 4 - p / 6), mix(P.mid, P.low, 0.35));
    }
  },
};
