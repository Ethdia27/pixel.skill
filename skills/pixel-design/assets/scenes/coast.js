// Coast: more than half the picture is empty blue. All the detail lives in the bottom fifth.
import { mix, sky, cumulus, water } from '../pixel.js';

export const palette = {
  high: '#1a5cab', mid: '#2f70b6', low: '#4f88c0', cloud: '#fcfeff', cloudMid: '#dfe6fb', cloudShade: '#bccbf2',
  sea: '#2b6796', seaDeep: '#1f4f7c', foam: '#a9cfe2', deck: '#ead2ac', deckShade: '#b7a383', ink: '#27303f',
  red: '#d9503f', teal: '#1f94ad', steel: '#cfd3d8', steelShade: '#9fa8b4',
};

const FERRY = `
  ..........................kk......................
  ..........................kk......................
  ...................kkkkkkkkkkkkkk.................
  .....rrrr..........wwwwwwwwwwwwww.................
  .....RRRR..........wgggwgggwgggww.................
  .....tttt..........wgGGwgGGwgGGws.................
  .....TTTT.....wwwwwwwwwwwwwwwwwwwwwwwwww..........
  .....tttt.....ssssssssssssssssssssssssss..........
  ..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.....
  ..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww.....
  ..wggwggwggwggwggwggwggwggwggwggwggwggwggwwww.....
  ..wgGwgGwgGwgGwgGwgGwgGwgGwgGwgGwgGwgGwgGwwww.....
  ..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww
  ttttttttttttttttttttttttttttttttttttttttttttttttt.
  .tttttttttttttttttttttttttttttttttttttttttttttttt.
  .TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT..
  ..rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr...
`;
const FERRY_KEY = { k: '#39424f', w: '#f3f5f6', s: '#cfd3d8', g: '#35506c', G: '#7fa6c4', t: '#1f94ad', T: '#177488', r: '#d9503f', R: '#a93a30' };

function lighthouse(g, x, base, h) {
  for (let j = 0; j < h; j++) {
    const half = 5 + Math.round((j / h) * 3), red = Math.floor(j / (h / 5)) % 2 === 1;
    for (let i = -half; i <= half; i++) {
      const lit = i < half * 0.3;
      g.set(x + i, base - h + j, red ? (lit ? palette.red : '#a93a30') : lit ? '#fbfbf8' : '#c9cfe0');
    }
  }
  const top = base - h;
  g.rect(x - 8, top - 2, 17, 2, palette.ink).rect(x - 7, top - 5, 1, 3, palette.ink).rect(x + 7, top - 5, 1, 3, palette.ink).rect(x - 7, top - 5, 15, 1, palette.ink);
  g.rect(x - 4, top - 10, 9, 8, '#35506c').rect(x - 2, top - 9, 5, 6, '#ffe9a3').rect(x, top - 10, 1, 8, palette.ink);
  g.rect(x - 5, top - 12, 11, 2, palette.red).rect(x - 3, top - 14, 7, 2, palette.red).rect(x - 1, top - 16, 3, 2, '#a93a30').rect(x, top - 19, 1, 3, palette.ink);
  g.rect(x - 1, base - 6, 4, 6, palette.ink).rect(x - 1, base - Math.round(h * 0.55), 2, 3, palette.ink);
}

// Drawn after the ferry, because the quay is nearer.
function furniture(g, w, deck) {
  const lamp = Math.round(w * 0.56);
  g.rect(lamp, deck - 34, 2, 36, palette.ink).rect(lamp - 5, deck - 35, 12, 1, palette.ink).rect(lamp - 6, deck - 34, 4, 3, '#ffe9a3').rect(lamp + 4, deck - 34, 4, 3, '#ffe9a3');
  const seat = Math.round(w * 0.6) + 6;
  g.rect(seat, deck - 9, 26, 3, palette.teal).rect(seat, deck - 5, 26, 2, palette.teal).rect(seat, deck - 3, 26, 1, '#177488');
  g.rect(seat + 2, deck - 6, 1, 8, palette.ink).rect(seat + 23, deck - 6, 1, 8, palette.ink);
}

const layout = ({ w, h }) => ({ sea: Math.round(h * 0.79), deck: Math.round(h * 0.91), light: Math.round(w * (w < 150 ? 0.24 : 0.2)) });

export default {
  paint(g, ctx) {
    const { rng, w, h } = ctx, { sea, deck, light } = layout(ctx);
    sky(g, { y1: sea, stops: [palette.high, palette.mid, palette.low], steps: 26 });
    const far = [palette.cloudMid, palette.cloudShade, mix(palette.cloudShade, palette.low, 0.35)];
    for (let x = -10; x < w; x += h * 0.34) cumulus(g, { x, base: sea, w: h * 0.45, h: h * rng.range(0.1, 0.17), colors: far, rng });
    const near = [palette.cloud, palette.cloudMid, palette.cloudShade];
    cumulus(g, { x: w * 0.42, base: sea, w: Math.min(w * 0.4, h * 0.75), h: Math.min(h * 0.34, w * 0.5), colors: near, rng });
    cumulus(g, { x: w * 0.74, base: sea, w: Math.min(w * 0.36, h * 0.6), h: Math.min(h * 0.28, w * 0.34), colors: near, rng });
    cumulus(g, { x: -w * 0.08, base: sea, w: Math.min(w * 0.42, h * 0.6), h: h * 0.22, colors: near, rng });

    water(g, { y0: sea, y1: deck, stops: [mix(palette.sea, palette.low, 0.35), palette.sea, palette.seaDeep], glint: mix(palette.sea, palette.foam, 0.45), rng, density: 0.012 });
    g.rect(0, sea, w, 1, palette.foam);

    // Breakwater and lighthouse.
    for (let x = -4; x < light + 24; x += 5) g.disc(x, sea + 6 + (x % 3), 4, (nx, ny) => (nx + ny < -0.2 ? '#8b92a0' : '#5c6473'), 3);
    lighthouse(g, light, sea + 4, Math.round(h * 0.23));

    // Quay: lit planks, one shadow line, posts, lamp, bench.
    g.rect(0, deck, w, h, palette.deck).rect(0, deck, w, 1, '#fbe9cb').rect(0, deck + 4, w, 1, palette.deckShade);
    g.rect(0, h - 5, w, 5, palette.deckShade);
    for (let x = 6; x < w; x += 14) g.rect(x, deck + 5, 1, h - deck - 10, '#d5bd97');
    for (let x = 12; x < w; x += 46) g.rect(x, deck - 5, 4, 6, palette.ink).rect(x - 1, deck - 6, 6, 2, '#4b586c');
  },

  animate(g, ctx, tick) {
    const { w } = ctx, { sea, deck, light } = layout(ctx);
    const x = Math.round(w * 0.72) - (w < 150 ? 20 : 0), bob = Math.floor(tick / 6) % 2;
    g.sprite(FERRY, FERRY_KEY, x, sea - 13 + bob);
    for (let i = 0; i < 48; i += 3) g.rect(x + i + ((tick >> 2) % 3), sea + 4 + bob, 2, 1, palette.foam);
    furniture(g, w, deck);
    const gull = (gx, gy, k) => { const up = (Math.floor(tick / 3) + k) % 2; g.set(gx, gy, palette.cloud).set(gx - 1, gy - up, palette.cloud).set(gx + 1, gy - up, palette.cloud).set(gx - 2, gy - 1 + up, palette.cloud).set(gx + 2, gy - 1 + up, palette.cloud); };
    gull(light + 22 + (Math.floor(tick / 3) % 30), sea - 40, 0);
    gull(light + 34 + (Math.floor(tick / 4) % 30), sea - 48, 1);
  },
};
