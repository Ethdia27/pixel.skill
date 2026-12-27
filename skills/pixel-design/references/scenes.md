# Painting scenes

- [The module](#the-module)
- [Grid methods](#grid-methods)
- [Scenery helpers](#scenery-helpers)
- [Order of work](#order-of-work)
- [Sprites](#sprites)
- [Light](#light)
- [Fitting every screen](#fitting-every-screen)
- [Animation](#animation)
- [Static images and tools](#static-images-and-tools)

## The module

```js
import { sky, ridge, stars, mix } from './pixel/pixel.js';

export default {
  paint(g, { rng, w, h }) {          // runs on load and resize
    const floor = Math.round(h * 0.8);
    sky(g, { y1: floor, stops: ['#1c1636', '#c25d6a', '#f3a872'], steps: 18, dither: 'bayer' });
    ridge(g, { y: floor + 4, amp: 20, scale: 40, color: '#4a2b5e', rng });
    g.rect(0, floor, w, h, '#140f26');
  },
  animate(g, { w, h }, tick) {       // optional, on a fresh copy of the painted grid
    if (tick % 16 < 8) g.set(w * 0.6, h * 0.5, '#ffd98a');
  },
};
```

Coordinates are cells, not pixels: a 1280x800 hero at 4px is 320x200. Later drawing covers earlier drawing. Colours are always `#rrggbb`, and there is no transparency; use `mix()` or dither. Use `rng`, never `Math.random()`, in `paint`, so the picture is the same on every load and resize. Do not use `rng` in `animate`; work everything out from `tick`.

`mount(canvas, scene, { unit: 4, seed: 1, fps: 8, motion: true })` shows it, filling the canvas's parent. It returns a function that stops everything, for use on unmount.

## Grid methods

All return the grid, so calls chain. Positions are rounded for you.

| Call | Draws |
|---|---|
| `set(x, y, c)` | one cell |
| `rect(x, y, w, h, c)` | filled box |
| `line(x0, y0, x1, y1, c)` | one-cell line |
| `disc(cx, cy, r, c, ry = r)` | filled ellipse; `c` may be `(nx, ny, x, y) => colour or null`, with `nx, ny` from -1 to 1, for shading or cutting |
| `ring(cx, cy, r, c, ry = r)` | outline |
| `sprite(art, key, x, y, { flip })` | ASCII art, see below |

`mix(a, b, t)` blends perceptually. `ramp(stops, n)` gives n flat tones.

## Scenery helpers

| Helper | Options | Notes |
|---|---|---|
| `sky(g, o)` | `y0, y1, stops, steps, dither` | `'none'` for clear day, `'bayer'` for haze and dusk, `'lines'` for night. 16 to 26 steps reads smooth, 5 to 8 reads graphic |
| `stars(g, o)` | `rng, y0, y1, density, colors` | repeat the dim colour in `colors` so that most stars are dim |
| `flare(g, x, y, colors)` | core to tip | two or three per sky at most |
| `cumulus(g, o)` | `x, base, w, h, colors, rng` | `[light, middle, shade]`; draw a paler far row first, then two or three big ones |
| `streak(g, o)` | `x, y, w, color, rng` | thin flat cloud |
| `ridge(g, o)` | `y, amp, scale, color, rng, rough, y1` | returns the top of each column, so you can stand trees on it |
| `conifer(g, o)` | `x, base, h, w, colors, style, rng` | `'facet'` with `[light, middle, dark, trunk]` or `'feather'` with `[body, fringe]` |
| `water(g, o)` | `y0, y1, stops, glint, rng, density` | add a one-cell foam line at `y0` |
| `ground(g, o)` | `y, color, lip, kind, size, rng` | `'flat'`, `'grass'` or `'zigzag'` |

These are starting points. Buildings, boats, machines, plants and people are what make the scene belong to the subject, and those you draw yourself. Read one of the files in `assets/scenes/` for how it is done.

## Order of work

1. **Blocks.** Sky, ground line, one rectangle where the subject goes. Render. Fix the composition now, while it costs nothing.
2. **Layers.** Two or three depth layers. Render at desktop and phone size.
3. **Subject.** This gets most of the time.
4. **Small life.** One or two things that reward a second look: a cat, a bird on a badger's head, a lit window. Stop there.
5. **Clear the sky.** Delete whatever ended up behind the title.

## Sprites

```js
const CAT = `
  .k...k.......
  .kkkkk.......
  .ykkyk.....kk
  .kkkkkkkkkk.k
  ..kkkkkkkkkk.
`;
g.sprite(CAT, { k: '#140f26', y: '#ffd98a' }, x, y);
```

`.` and space are transparent. A character missing from the key throws an error.

Working rules:

- **Silhouette first.** Draw it in one colour. If you cannot tell what it is, colour will not save it.
- **Sizes:** props 8 to 16 cells, characters 16 to 28 tall, the main subject a quarter to a half of the scene height. When a character is hard to read, make it bigger before adding detail.
- **Characters:** head a third to half of the height. Eyes are one or two dark cells, set wide and low. No nose, small mouth or none.
- **No black outlines.** Separate shapes by colour. If an edge gets lost, darken the neighbour's shade.
- **Clean steps.** Curves should step evenly, such as 4, 2, 1, 1, 2, 4. A lone cell sticking out of a run looks like a mistake.
- **Clusters.** Shade in patches of at least three or four cells. Scattered single cells read as noise, unless they are stars, glints or flowers.
- **Three tones** per material are enough: light on the side facing the light, shade on the other, middle for the rest.
- **Symmetry:** draw half and mirror by eye, then break it with the light side and one asymmetrical detail.

For shapes with straight sides, loops over `rect` are quicker and cleaner than ASCII. See `lighthouse()` in `coast.js` and the shop in `examples/bakery/scene.js`.

## Light

Choose one direction for the whole scene; upper left suits left-to-right reading. Then:

- Every solid has a lit side and a shaded side, even at 8 cells wide.
- Add one bright row along the top of flat surfaces such as roofs, quays and tables. It does more than any texture.
- Glow is dither. For light on the ground, set every second cell (`(x + y) % 2`) in a warm colour, and tighten or stop the pattern as it falls off.
- For round things compute a sphere normal inside `disc`, as `orbit.js` does, so that the shadow edge curves. A straight cut makes it look like a gem.
- Letting a dark side vanish into a dark sky looks better than outlining it.

## Fitting every screen

The grid changes size, the cells do not. A phone sees 98 cells across, a laptop 320, a large monitor 480 or more.

- Position by fractions of `w` and `h`; size the subject in cells with limits: `Math.min(w * 0.2, h * 0.25)`.
- Put all shared positions in one `layout({ w, h })` function used by both `paint` and `animate`.
- Below about 150 cells wide, move the subject toward the middle and drop side props.
- Trees and clouds need a width limit as well, or they turn into towers on phones: `Math.min(h * 0.6, w * 0.95)`.
- Leave slack in the calm area. Titles wrap to more lines on phones.

## Animation

Small, slow and in whole cells. Good things to move: drifting birds, a windmill, smoke, a blinking lamp, a boat that bobs by one cell. Two or three per scene.

- `Math.floor(tick / 3)` slows something to a third of the frame rate.
- Loop travel with `(x0 + tick) % (w + size)` so things leave and return offscreen.
- Anything in `animate` is drawn over everything in `paint`. If something should be in front of a moving object, draw it in `animate` after that object.
- Never move the camera or the title.

## Static images and tools

A rendered PNG at `--scale 1` is usually under 10 KB. For a page without scripts, or as a poster frame:

```html
<img src="scene.png" width="1280" height="800" alt="" style="image-rendering: pixelated">
```

Width and height must be a whole multiple of the image's own size.

```bash
node scripts/render.mjs scene.js scene.png --size 320x200 --scale 1 --tick 40
node scripts/sprite.mjs cat.txt cat.svg --key "k=#140f26,y=#ffd98a"   # sprite as SVG
node scripts/sprite.mjs edge.txt --mask                               # CSS url() for mask-image
node scripts/sprite.mjs icons.txt icons.svg --sheet                   # icon sheet, format as in assets/src/icons.txt
```

Decorative scenes get `aria-hidden="true"` (canvas) or `alt=""` (image). If the picture carries information, describe it in text nearby.
