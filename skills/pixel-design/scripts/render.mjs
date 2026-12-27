#!/usr/bin/env node
// Render a scene module to PNG, so you can look at it or ship it as a static image.
//
//   node render.mjs scene.js out.png --size 320x180 --scale 4 --seed 1 --tick 0
//
// The module's default export (or a named one, via --name) is { paint, animate? }.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Grid, random } from '../assets/pixel.js';
import { png } from './png.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const [w, h] = opt('size', '320x180').split('x').map(Number);
const scale = Number(opt('scale', 4)), seed = Number(opt('seed', 1)), tick = Number(opt('tick', 0));
const name = opt('name', 'default');
const [file, out] = args;
if (!file || !out || !w || !h) {
  console.error('Usage: node render.mjs scene.js out.png [--size 320x180] [--scale 4] [--seed 1] [--tick 0] [--name default]');
  process.exit(2);
}
const scene = (await import(pathToFileURL(resolve(file))))[name];
if (!scene?.paint) throw new Error(`${file} has no "${name}" export with a paint() function`);
const g = new Grid(w, h), ctx = { rng: random(seed), w, h };
scene.paint(g, ctx);
scene.animate?.(g, ctx, tick);
writeFileSync(out, png(g, scale));
console.log(`${out}: ${w}x${h} cells at ${scale}x, ${new Set(g.data).size} colours`);
