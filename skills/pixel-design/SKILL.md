---
name: pixel-design
description: Design and build websites, landing pages, app screens and UI components in illustrated pixel-art style, with real scenery, crisp bitmap lettering and a full component kit. Use this skill whenever the user asks for pixel art, pixel design, 8-bit, 16-bit, retro game, lo-fi, sprite, dithered or bitmap looks in a web page, app, dashboard, hero, poster, icon set, 404 page or empty state, or wants an existing interface restyled that way, even if they only say "make it pixelated" or "like an old game". Also use it to draw pixel scenes, sprites, icons or fonts for the web, and to fix blurry or uneven pixel art in a browser.
license: MIT
---

# Pixel design

The goal is a page that looks like a pixel-art poster someone drew for this one subject, and that still works as a good website. Think of travel posters and film posters redrawn on a small grid: a big calm sky, one subject, lettering set on the same grid as the picture.

That is a different thing from "game UI". Black outlined boxes, Press Start 2P everywhere, purple neon, scanlines, hearts, coins and INSERT COIN are what everyone gets by default, and they say nothing about the subject. Use them only if the user asks for them.

## What makes it work

1. **One grid.** Art, lettering, borders and spacing are all whole multiples of the same cell. The kit uses a 4px cell for art and headlines (`--u`) and a 2px cell for text and controls (`--h`). One element off the grid is what makes pixel work look fake.
2. **Calm area for words.** Leave 40 to 60 percent of the picture as open sky or solid ground and put the title there. Text over trees, clouds or buildings is unreadable at this resolution, because letters and art have the same grain.
3. **One subject.** One thing the eye goes to, taken from the product: a ferry, a fire tower, a bakery window. Detail lives around it and nowhere else.
4. **Depth by fading.** Three to five layers. Each step back moves toward the sky colour and loses contrast. The front layer is darkest.
5. **Few colours, bent ramps.** Shadows shift toward blue or purple and lights toward yellow; do not just darken. Keep one accent under about 5 percent of the picture, then use that same accent for the main button.
6. **The page continues the picture.** Sky at the top, ground at the bottom. The colour at the bottom of the scene becomes the next section's background, sections meet at terrain edges, and the footer is soil, sea or road.

## Workflow

### 1. Decide the picture

Before any code, write four short lines for yourself: the subject, the place and time of day, where the calm area is (sky or ground), and the one accent colour. If the user gave a brand, its colours lead.

Then pick a mood. `coast` (bright blue day), `fair` (warm sepia and leaf green), `dusk` (teal haze and silhouettes) and `orbit` (navy night) ship with the kit. If none fits the subject, make one: read `references/moods.md`, which also describes how each mood is composed and which layouts suit it.

The four scenes in `assets/scenes/` are worked examples. Reusing one as is gives the user someone else's picture, so do that only for a quick draft. Draw their subject.

### 2. Set up the files

Copy what you need into the project, for example into `pixel/`, keeping the layout so font paths resolve:

```
pixel/pixel.css   pixel/pixel.js   pixel/icons.svg   pixel/fonts/*.woff2
```

`assets/starter.html` is a working page skeleton. In React, Vue or Tailwind projects, follow the section on frameworks in `references/interface.md`. Pages must be served over http; ES modules and `icons.svg#name` do not load from `file://`.

### 3. Paint the scene

Read `references/scenes.md` first. A scene is a module with `paint(g, ctx)` and an optional `animate(g, ctx, tick)`. Helpers cover skies, clouds, ridges, trees, water, stars and ground; anything specific is drawn as ASCII sprites or rectangles.

Render it to a PNG and look at it. This loop is where the quality comes from, so expect three or four rounds:

```bash
node <skill>/scripts/render.mjs scene.js out.png --size 320x200 --scale 3   # desktop
node <skill>/scripts/render.mjs scene.js out.png --size 98x190 --scale 5    # phone, 390px wide at 4px
```

It needs Node 22 or later and nothing else. The scene's own import of `pixel.js` has to resolve on disk, not only through a bundler alias. Look for: is the subject clear at a glance, is the calm area really empty, do layers separate, does the phone crop still hold.

### 4. Build the interface

Use the classes in `pixel.css`; `references/interface.md` lists them with markup, app layout advice, states and motion. For lettering sizes, long text, other languages and custom fonts, read `references/type.md`.

Match the amount of art to the job:

| Kind of screen | Art | Interface |
|---|---|---|
| Landing page, event, portfolio | Full first screen | Sits in the calm area, then continues below |
| App or dashboard | A strip, 20 to 35 percent of the first screen, or empty states only | Quiet panels in the mood's colours |
| Restyle with a light touch | Icons, headings, one spot illustration | Leave the layout alone |

Write real copy for the subject. Keep semantic HTML, labels, and visible focus; the kit supports them, and the style is no reason to lose them.

### 5. Check it

```bash
node <skill>/scripts/check.mjs http://localhost:8000/ --widths 1280,390 --shots ./shots
```

It reports smooth corners, blurred shadows, art at fractional scales, fonts off their grid, text starting between pixels, easing that is not stepped, low contrast and sideways scroll. Fix the errors, then open the screenshots and judge what a script cannot: whether words sit on calm areas, whether the page has one subject, and whether it could belong to any other product. If it could, the picture is not specific enough yet.

If Playwright is not available, take screenshots another way and go through the same list by hand.

## Rules that prevent the usual failures

- Pixel font sizes are 10 times a whole number of pixels: 20, 30, 40, 60, 80. The kit's type classes already do this. Never size them with a bare `clamp()` or `vw`.
- Art is shown at a whole-number scale with `image-rendering: pixelated`. `mount()` handles this, including on 125% and 150% displays.
- Use `round(…, 4px)` on heights and padding that come from `vh`, `svh` or `vw`, so whatever follows stays on the grid.
- Call `snap()` once after mounting, and again after inserting content. Centred text otherwise lands on half pixels.
- No `border-radius`, blurred shadows, `filter: blur`, soft gradients or fades. Corners are clipped by a cell, shadows are hard, blends are dithered.
- Motion is in steps and mostly in the scenery: 8 frames a second, whole-cell moves. The kit stops all of it under reduced motion.
- Paragraphs longer than about three lines use `.px-prose`, a plain face. Pixel text is for headings, labels, numbers and short copy.
- Do not enlarge a small sprite inside a scene to make it bigger. Redraw it larger. Mixed cell sizes are the clearest sign of careless pixel art.
- Draw original art. If the user names a film, game or character, take the mood and composition, not the character or logo, unless they own it.
