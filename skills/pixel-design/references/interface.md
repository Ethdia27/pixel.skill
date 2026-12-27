# Interface

- [Components](#components)
- [Terrain edges](#terrain-edges)
- [App screens](#app-screens)
- [Spacing](#spacing)
- [States and motion](#states-and-motion)
- [Accessibility](#accessibility)
- [Frameworks](#frameworks)
- [Making new components](#making-new-components)

Put `class="px"` on `<body>`, or on the container you are styling. See `examples/kit` in the repository for everything below in all moods.

## Components

```html
<a class="px-btn" href="/book">Book</a>
<button class="px-btn px-btn--quiet">Not now</button>
<button class="px-btn px-btn--icon" aria-label="Search"><svg class="px-icon" aria-hidden="true"><use href="pixel/icons.svg#search"/></svg></button>

<div class="px-panel">…</div>            <!-- add px-panel--tint for a filled one -->

<label class="px-label" for="n">Name</label>
<input class="px-field" id="n" aria-describedby="nh" aria-invalid="true">
<p class="px-hint" id="nh">Add your name.</p>
<span class="px-select"><select class="px-field">…</select></span>

<label class="px-check"><input type="checkbox"> Remember me</label>
<label class="px-check"><input type="radio" name="r"> Window seat</label>
<label class="px-switch"><input type="checkbox" role="switch"> Alerts</label>

<span class="px-tag">Draft</span> <span class="px-tag px-tag--good">Open</span> <span class="px-tag px-tag--bad">Closed</span>

<div class="px-tabs" role="tablist"><button role="tab" aria-selected="true">Week</button>…</div>
<nav class="px-tabs"><a href="/" aria-current="page">Home</a>…</nav>

<div class="px-meter" role="progressbar" aria-label="Upload" aria-valuenow="40" aria-valuemin="0" aria-valuemax="100" style="--value:40"></div>

<table class="px-table">…</table>
<hr class="px-rule">
<div class="px-toast" role="status">Saved</div>

<dialog class="px-dialog" aria-labelledby="t"><h2 class="px-title" id="t">Leave?</h2><form method="dialog">…</form></dialog>
```

Icons, 12x12 cells: `arrow-right arrow-left chevron-down chevron-right check close menu plus minus search home user bell mail calendar clock pin download upload play pause settings trash edit lock star heart sun moon info warning external`. Draw missing ones in the format of `assets/src/icons.txt`. Give icons a visible label unless the meaning is universal.

The kit styles tabs, menus and dialogs but adds no behaviour. Native `<dialog>` with `showModal()` gives focus handling for free; tabs need arrow-key handling if you use `role="tab"`.

## Terrain edges

A strip that rises over the section above, in the colour of the section it belongs to:

```html
<footer class="px-ground"><i class="px-edge px-edge--wave"></i>…</footer>
<section style="background:var(--paper)"><i class="px-edge px-edge--ridge" style="--fill:var(--paper)"></i>…</section>
```

Shapes: zigzag (default), `--grass`, `--wave`, `--cloud`, `--ridge`. Leave at least 40px of padding at the bottom of the section above. To make one that suits the subject, such as rooftops, a skyline or drips, draw one repeat as ASCII, run `sprite.mjs --mask`, and set `--shape`, `--cols` and `--rows`. One or two edges per page; between every section they turn into wallpaper.

## App screens

People use an app every day, so the picture must not get in the way of the work.

- One strip of scene at the top of the main view, or none. Let it say something true, such as the weather, time of day or progress.
- The scene's ground colour is the app background, so the strip has no visible end.
- One Poster word for the product name. Headings use `px-title`. Data uses PX Text, which has equal-width digits.
- Use the accent for the main action and the active place only. Status uses `--good` and `--bad` with a word, never colour alone.
- Prefer rows with dotted rules to a grid of cards. Use one panel for the thing that is separate.
- Put charm in the empty states, loading, errors and success: a 48 to 96 cell sprite and one plain sentence.
- On phones the side navigation becomes a bottom bar with icons and labels.
- For dense tables and data tools, switch the cells to a plain text face and keep pixel type for headings, tabs and buttons.

## Spacing

Multiples of 4px everywhere: 4, 8, 12, 16, 24, 32, 48, 64, 96. `--gutter` is the page margin. Give sizes from `vh`, `vw` or percentages a `round(…, 4px)`. Grid columns with `fr` can land on half pixels, which `snap()` corrects for text.

## States and motion

- **Hover** lightens the face. **Press** pushes the button down two cells onto its lip. **Focus** is a solid two-cell ring. **Disabled** loses its lip.
- **Loading** is a `px-meter` filling in blocks, or a two to four frame sprite.
- **Entrances:** `.px-rise` moves up six cells in six steps. Use it once, on load, for the title block. No fading.
- **Anything else** uses `steps()`: `transition: translate .2s steps(4, end)`, moving by whole cells.
- A modal's backdrop is a checkerboard in the ground colour. No blur.

Hidden until scrolled into view is a bad trade: it breaks printing, screenshots and search, and pixel art does not need it.

## Accessibility

- The shipped moods meet WCAG AA for text. Recheck after changing a token.
- Text over a scene: compare against the lightest and the darkest sky tone it can touch at any width.
- The Poster font shows capitals, but write normal case in the HTML, because some screen readers spell out capitals.
- Targets are 44px high by default. Keep that on phones.
- Motion stops under `prefers-reduced-motion`; the first frame is a complete picture.
- Forced-colours mode gets real borders. If you add a component built on shadows, give it one too.

## Frameworks

**React.** Mount in an effect and clean up. Put `pixel.css` in the global styles.

```jsx
import { useEffect, useRef } from 'react';
import { mount, snap } from './pixel/pixel.js';

export function Scene({ scene, seed = 1, unit = 4, className = '', children }) {
  const ref = useRef(null);
  useEffect(() => mount(ref.current, scene, { unit, seed }), [scene, seed, unit]);
  return (
    <div className={`px-scene ${className}`}>
      <canvas ref={ref} aria-hidden="true" />
      {children}
    </div>
  );
}
```

Call `snap()` in an effect of the page component, after its content has rendered. In Next.js this component needs `'use client'`; the scene modules themselves run anywhere. For a first paint without scripts, render a PNG and set it as the container's background with `image-rendering: pixelated`.

**Vue and Svelte.** The same, in `onMounted` / `onMount`, returning or calling the clean-up function.

**Tailwind.** Import `pixel.css` after Tailwind's base layer. Map the tokens (`paper: 'var(--paper)'` and so on), set `borderRadius` to 0, and do not use its `shadow-*`, `blur-*` or `rounded-*` utilities inside `.px`.

**An existing component library.** Keep its behaviour and replace the skin: tokens, radius 0, the four-shadow edge below, and the font. Do not rebuild working menus and date pickers for the look.

**React Native, Flutter, native.** The CSS does not apply, but the scenes do: render PNGs with `render.mjs` at scale 1 and draw them with nearest-neighbour scaling at whole multiples. The fonts can be built as `.ttf` by changing the output file name.

## Making new components

Corners come from shadows, so outlines and children are never clipped:

```css
.my-box {
  background: var(--paper); margin: var(--h);
  box-shadow: 0 calc(var(--h) * -1) var(--line), 0 var(--h) var(--line),
              calc(var(--h) * -1) 0 var(--line), var(--h) 0 var(--line);
}
```

The margin makes room for the shadow. For a raised look replace the bottom shadow with a darker, two-cell one. Keep boxes flat otherwise: bevels on all four sides look like an old operating system, which is a different style.
