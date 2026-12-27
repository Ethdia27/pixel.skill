# Lettering

## The bundled fonts

All four were drawn for this kit and are MIT licensed, about 4 KB each.

| Family | Use | Looks like |
|---|---|---|
| `PX Poster` | Titles | Capitals only, three-cell stems, clipped corners |
| `PX Poster Outline` | Titles on black | The same letters, hollow |
| `PX Text` 400 and 700 | Everything else | One-cell strokes, upper and lower case |

They cover English and most Western and Central European languages, common punctuation, currency and arrows. Greek, Cyrillic, Vietnamese and Asian scripts are not covered; see below.

## Sizes

Every font here is ten cells to the em, so **font-size is always 10 times the cell**:

| Cell | font-size | For |
|---|---|---|
| 2px | 20px | body, labels, buttons |
| 4px | 40px | section titles in Poster, bold titles in Text |
| 6 to 12px | 60 to 120px | the main title |

At 20px, PX Text is about as large as a normal 16px face, so it is the smallest size for reading. Do not go to 10px.

The outline font is drawn on half cells: its cell must be an even number of pixels, so 40, 60, 80.

```html
<h1 class="px-poster px-poster--l">Slow Ferry</h1>                  <!-- grows with the screen in whole pixels -->
<h1 class="px-poster px-poster--l px-poster--outline">Low Orbit</h1>
<h2 class="px-poster">Makers</h2>                                    <!-- 40px -->
<h2 class="px-title">Today from the harbour</h2>                     <!-- PX Text bold, 40px -->
<h3 class="px-title px-title--s">Fire risk</h3>                      <!-- 20px bold -->
<p class="px-wide">Harbour to Little Island</p>                      <!-- tracked capitals, one short line -->
<p class="px-prose">A longer paragraph…</p>
```

For a custom size set the cell: `style="--c: 7px"` on `.px-poster`. For a fluid one, keep `round()`: `--c: clamp(4px, round(down, 0.6vw, 1px), 9px)`.

The kit's cells follow the reader's default font size, rounded to a whole pixel, so larger browser text still works. That is lost if you hard-code px, so prefer the classes or `calc(var(--h) * n)`.

## Setting titles

- One title per screen in Poster. Two or three words, on one or two lines. Break lines by sense with `<br>`.
- White or the darkest tone. A flat colour: no gradient, no drop shadow. If the title needs help to stand out, the area behind it is too busy.
- Match the picture's grain: a title cell of one to three art cells looks drawn into the scene.
- Letter spacing in whole cells only.
- Accented capitals (É, Ö, Ş) need room above and below. If a title of two or more lines has them, set `style="--lead: 16"`; the default is 12 cells from line to line.

## Long text

Pixel text slows people down after a few lines. Paragraphs, articles, terms and help pages use `.px-prose`, or the brand's own text face. If the user insists on pixel text for body copy, keep it at 20px or more with lines under 60 characters.

## Other scripts, or another flavour

Not every "pixel" font sits on a clean grid. These were measured, and all are under the SIL Open Font License on Google Fonts:

| Font | Crisp at multiples of | Notes |
|---|---|---|
| Press Start 2P | 8px | wide arcade face; the default everyone uses |
| Silkscreen | 8px | small capitals, good for tiny labels at 16px |
| Tiny5 | 8px | very compact |
| Micro 5 | 11px | compact, square |
| Jacquard 24 | 43px | blackletter, for display |
| DotGothic16 | 16px | Japanese, and Latin to match; very slightly off square |
| Jersey 10 | 56/3px, so use 56px | multiples of 18.67px |
| Pixelify Sans, VT323 | none exactly | rounded or uneven cells; never fully crisp |

For Chinese or Korean, look for a font with a stated bitmap size, such as Fusion Pixel at 8, 10 or 12px, and use multiples of that. Check the licence before bundling.

Set the font's crisp size as the unit for `font-size`. `scripts/check.mjs` only knows the bundled `PX` families, so check others by zooming into a screenshot.

## Drawing your own

Glyphs are plain text, one per line, rows separated by `/`:

```
A .###./#...#/#...#/#####/#...#/#...#/#...#
```

```bash
pip install fonttools brotli
python scripts/build_font.py my-font.txt my-font.woff2 --name "Brand Pixel" --rows 7
```

`assets/src/px-text.txt` and `px-poster.txt` are the sources of the bundled fonts, so the quickest way to a brand face is to copy one and change the letters that carry character: A, E, G, K, M, R, S, a, e, g. Options: `--bold`, `--outline`, `--caps`, `--space N`. Accented letters are composed for you from the base letters.

Pick one or two habits and apply them to every letter, for example low crossbars or clipped corners. That is what makes a set of glyphs look like a typeface.
