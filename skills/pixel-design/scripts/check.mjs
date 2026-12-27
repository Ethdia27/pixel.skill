#!/usr/bin/env node
// Open a page and report whatever breaks the pixel grid. Needs Playwright.
//
//   node check.mjs http://localhost:8000/ [--widths 1280,390] [--shots ./shots]
//
// Mark deliberate exceptions with data-soft on the element or a parent.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const widths = opt('widths', '1280,390').split(',').map(Number), shots = opt('shots');
const url = args[0];
if (!url) { console.error('Usage: node check.mjs <url> [--widths 1280,390] [--shots dir]'); process.exit(2); }

let chromium;
try { ({ chromium } = createRequire(join(process.cwd(), 'x.js'))('playwright')); }
catch { console.error('Playwright was not found. Run: npm i -D playwright && npx playwright install chromium'); process.exit(2); }

function audit() {
  const found = new Map();
  const say = (level, rule, el, detail) => {
    const id = el ? el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + [...el.classList].map((c) => `.${c}`).join('') : 'page';
    const key = `${level}|${rule}`, list = found.get(key) ?? found.set(key, []).get(key);
    const text = detail ? `${id} (${detail})` : id;
    if (!list.includes(text)) list.push(text);
  };
  const dpr = devicePixelRatio, whole = (v) => Math.abs(v * dpr - Math.round(v * dpr)) < 0.02;
  // Blur radius is the third length of a shadow; colours are stripped first.
  const blurred = (s) => s !== 'none' && s.replace(/(rgba?|color|oklab|oklch|lab|lch)\([^)]*\)/g, '').split(',').some((p) => parseFloat(p.match(/-?[\d.]+px/g)?.[2] ?? 0) > 0);
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = c; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  if (document.documentElement.scrollWidth > innerWidth) say('ERROR', 'Page scrolls sideways', null, `${document.documentElement.scrollWidth}px in ${innerWidth}px`);
  for (const f of document.fonts) if (f.status === 'error') say('ERROR', 'Font failed to load', null, f.family);

  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('[data-soft], svg') || !el.checkVisibility({ visibilityProperty: true })) continue;
    const s = getComputedStyle(el);
    if (parseFloat(s.borderTopLeftRadius) > 0) say('ERROR', 'Smooth rounded corner', el, s.borderRadius);
    if (blurred(s.boxShadow) || blurred(s.textShadow)) say('ERROR', 'Blurred shadow', el);
    if (/blur\(/.test(s.filter + (s.backdropFilter ?? ''))) say('ERROR', 'Blur filter', el);
    for (const [kind, time, ease] of [['transition', s.transitionDuration, s.transitionTimingFunction], ['animation', s.animationName === 'none' ? '0s' : s.animationDuration, s.animationTimingFunction]]) {
      if (time.split(',').some((t) => parseFloat(t) > 0) && !/steps/.test(ease)) say('WARN', `Smooth ${kind}, use steps()`, el, ease);
    }
    if (el.matches('img, canvas, video')) {
      const nw = el.naturalWidth || el.width, r = el.getBoundingClientRect(), scale = (r.width / nw) * dpr;
      if (s.imageRendering !== 'pixelated' && s.imageRendering !== 'crisp-edges') say('ERROR', 'Image is smoothed, set image-rendering: pixelated', el);
      if (Math.abs(scale - Math.round(scale)) > 0.02) say('ERROR', 'Art is not at a whole-number scale', el, `${scale.toFixed(2)}x`);
    }

    const words = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
    if (!words.length) continue;
    if (/^"?PX /.test(s.fontFamily)) {
      const size = parseFloat(s.fontSize), cell = (size / 10) * dpr * (s.fontFamily.includes('Outline') ? 0.5 : 1);
      if (Math.abs(cell - Math.round(cell)) > 0.02) say('ERROR', 'Pixel font off its grid (font-size must be 10 x a whole cell)', el, s.fontSize);
      if (s.letterSpacing !== 'normal' && !whole(parseFloat(s.letterSpacing))) say('ERROR', 'Letter spacing is not whole pixels', el, s.letterSpacing);
      const range = document.createRange();
      range.selectNodeContents(words[0]);
      const box = range.getClientRects()[0];
      if (box && (!whole(box.left) || !whole(box.top + scrollY))) say('WARN', 'Text starts between pixels, add data-snap and call snap()', el, `x ${box.left.toFixed(2)}, y ${(box.top + scrollY).toFixed(2)}`);
    }
    // Contrast against the nearest solid background. Text over a scene has to be judged by eye.
    let bg = null, up = el;
    for (; up && !bg; up = up.parentElement) {
      if (up.classList.contains('px-scene') || up.querySelector(':scope > canvas')) break;
      const c = rgba(getComputedStyle(up).backgroundColor);
      if (c[3] === 255) bg = c.slice(0, 3);
    }
    if (bg && !el.closest(':disabled, [aria-disabled="true"]')) {
      const [a, b] = [lum(rgba(s.color).slice(0, 3)), lum(bg)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
      const big = parseFloat(s.fontSize) >= 24;
      if (ratio < (big ? 3 : 4.5)) say('ERROR', 'Low text contrast', el, `${ratio.toFixed(1)}:1`);
    }
  }
  return [...found].map(([k, list]) => [...k.split('|'), list]);
}

const browser = await chromium.launch();
if (shots) mkdirSync(shots, { recursive: true });

async function check(width) {
  const out = [`\n${url} at ${width}px`];
  let errors = 0;
  const fail = (text) => { errors++; out.push(`  ERROR ${text}`); };
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 780 : 800 } });
  page.on('pageerror', (e) => fail(`Script error: ${e.message}`));
  page.on('requestfailed', (r) => fail(`Request failed: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) fail(`HTTP ${r.status()}: ${r.url()}`); });
  // Measure only once the network is quiet and no font is on its way.
  await page.goto(url, { waitUntil: 'networkidle', timeout: 20000 }).catch((e) => fail(e.message.split('\n')[0]));
  await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 10000 }).catch(() => fail('Fonts did not finish loading'));
  await page.waitForTimeout(200);
  const report = await page.evaluate(audit);
  for (const [level, rule, list] of report) {
    if (level === 'ERROR') errors += list.length;
    out.push(`  ${level} ${rule}\n    ${list.slice(0, 6).join('\n    ')}${list.length > 6 ? `\n    and ${list.length - 6} more` : ''}`);
  }
  if (out.length === 1) out.push('  On the grid.');
  if (shots) {
    const file = join(shots, `${width}.png`);
    await page.screenshot({ path: file, fullPage: true });
    out.push(`  Screenshot: ${file}`);
  }
  return { errors, text: out.join('\n') };
}

const results = await Promise.all(widths.map(check));
await browser.close();
for (const r of results) console.log(r.text);
process.exit(results.some((r) => r.errors) ? 1 : 0);
