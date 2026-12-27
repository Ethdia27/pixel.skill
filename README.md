# pixel.skill

A skill that teaches Claude to design websites and apps as illustrated pixel art: a real scene for the subject, lettering on the same grid, and an interface that still works.

![A ferry company's site: big blue sky, white clouds, a lighthouse and a quay](docs/ferry.png)

| | |
|---|---|
| ![A makers' fair with a badger, trees and a stall](docs/fair.png) | ![A bakery window lit before dawn](docs/bakery.png) |
| ![A trail conditions app with a fire tower at dusk](docs/lookout.png) | ![A radio player under a ringed planet](docs/radio.png) |

These are live HTML pages, not mock-ups. Every picture is drawn by code, and all text is real text.

## Install

**Claude Code, as a plugin**

```
/plugin marketplace add ethdia27/pixel.skill
/plugin install pixel-design@pixel-skill
```

**Claude Code, by hand**

```bash
git clone https://github.com/ethdia27/pixel.skill
mkdir -p ~/.claude/skills
cp -r pixel.skill/skills/pixel-design ~/.claude/skills/
```

**Claude apps:** zip the `skills/pixel-design` folder and upload it where you manage your skills.

## Use

Ask for what you want:

- "Make a pixel art landing page for my plant shop."
- "Restyle this dashboard in pixel style, but keep it usable."
- "Draw a pixel 404 page with a lost hiker."
- "Turn our logo letters into a pixel font."

It works best when you say what the product is, where it might take place, and what time of day it feels like.

## What is inside

| | |
|---|---|
| `SKILL.md` and `references/` | How to compose a scene, choose colours, set type and keep an interface usable |
| `assets/pixel.js` | A small painter: skies, clouds, ridges, trees, water, sprites, stepped animation. No dependencies |
| `assets/pixel.css` | Four moods and a component kit on one grid |
| `assets/fonts/` | Two original typefaces in four files, about 4 KB each, for most European languages |
| `assets/icons.svg` | 32 icons |
| `assets/scenes/` | Four worked scenes |
| `scripts/render.mjs` | Scene to PNG, so Claude can look at its own drawing and improve it |
| `scripts/check.mjs` | Opens a page and reports what is off the grid, blurry, low in contrast or too wide |
| `scripts/sprite.mjs`, `scripts/build_font.py` | ASCII art to SVG, and to a webfont |

![The component kit](docs/kit.png)

## Run the examples

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/examples/ferry/`, or `fair`, `bakery`, `lookout`, `radio` and `kit`.

Using the kit needs only a current browser (Chrome 125, Safari 16.2, Firefox 121 or later). The scripts need Node 22; the checker also needs [Playwright](https://playwright.dev), and the font builder needs `pip install fonttools brotli`.

## Change it

- Icons: edit `assets/src/icons.txt`, then `node scripts/sprite.mjs assets/src/icons.txt assets/icons.svg --sheet`
- Fonts: edit `assets/src/px-*.txt`, then `sh scripts/build_fonts.sh`
- After any change to the kit, run `scripts/check.mjs` on the example pages

## Licence

MIT, including the fonts, icons and scenes. The businesses in the examples are invented.
