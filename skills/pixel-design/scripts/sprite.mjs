#!/usr/bin/env node
// ASCII art -> SVG. Neighbouring cells of one colour are merged, so there are
// few shapes and no seams.
//
//   node sprite.mjs art.txt out.svg --key "k=#2b2b2b,w=#ffffff"   one sprite
//   node sprite.mjs icons.txt icons.svg --sheet                   <symbol> sheet, uses currentColor
//
//   node sprite.mjs art.txt --mask                                prints a CSS url() for mask or background
//
// "." and space are transparent. In --sheet mode a line "= name" starts each icon.
import { readFileSync, writeFileSync } from 'node:fs';
import { parse, spriteSize } from '../assets/pixel.js';

/** One path per colour, built from maximal rectangles. */
export function paths(rows, key) {
  const art = parse(rows).map((r) => [...r]), done = art.map((r) => r.map(() => false)), out = new Map();
  for (let y = 0; y < art.length; y++) for (let x = 0; x < art[y].length; x++) {
    const ch = art[y][x];
    if (done[y][x] || ch === '.' || ch === ' ') continue;
    if (key && !(ch in key)) throw new Error(`No colour given for "${ch}"`);
    const free = (i, j) => art[j]?.[i] === ch && !done[j][i];
    let w = 1, h = 1;
    while (free(x + w, y)) w++;
    grow: for (;; h++) for (let i = 0; i < w; i++) if (!free(x + i, y + h)) break grow;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) done[y + j][x + i] = true;
    const c = key ? key[ch] : 'currentColor';
    out.set(c, (out.get(c) ?? '') + `M${x} ${y}h${w}v${h}h-${w}z`);
  }
  return [...out].map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('');
}

export function svg(rows, key) {
  const { w, h } = spriteSize(rows);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${paths(rows, key)}</svg>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), sheet = args.includes('--sheet'), mask = args.includes('--mask');
  const k = args.indexOf('--key');
  const key = k < 0 ? null : Object.fromEntries(args.splice(k, 2)[1].split(',').map((p) => p.split('=')));
  const [src, out] = args.filter((a) => a !== '--sheet' && a !== '--mask');
  if (!src || (!out && !mask)) { console.error('Usage: node sprite.mjs art.txt out.svg [--key "k=#000000,w=#ffffff"] [--sheet]'); process.exit(2); }
  const text = readFileSync(src, 'utf8').replace(/^# .*\n/gm, '');
  if (mask) {
    console.log(`url("data:image/svg+xml,${encodeURIComponent(svg(text, key)).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'")}")`);
  } else if (sheet) {
    const icons = text.split(/^= /m).slice(1).map((b) => {
      const [name, ...rows] = b.trimEnd().split('\n');
      const { w, h } = spriteSize(rows);
      if (new Set(rows.map((r) => r.length)).size > 1) throw new Error(`Icon "${name}" has uneven rows`);
      return `<symbol id="${name}" viewBox="0 0 ${w} ${h}">${paths(rows)}</symbol>`;
    });
    writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">\n${icons.join('\n')}\n</svg>\n`);
    console.log(`${out}: ${icons.length} icons`);
  } else {
    writeFileSync(out, svg(text, key));
    console.log(`${out}: ${Object.values(spriteSize(text)).join('x')}`);
  }
}
