# Moods

How the four shipped moods are composed, and how to make a new one.

Set a mood on any element: `<html data-mood="dusk">`, or per section. It fills the colour tokens used by every component.

## The four moods

### coast: bright day, almost empty

- **Composition:** more than half the picture is plain blue. Tall white clouds rise from the horizon, and all fine detail sits in the bottom fifth. Small title with wide tracking under it, high in the sky.
- **Colour:** sky from `#1a5cab` down to `#4f88c0` in about 26 flat steps with no dither. Clouds in white, pale lavender and blue-lavender, never grey. Sand and one red accent.
- **Good for:** travel, booking, weather, wellbeing, portfolios, anything that should feel open.
- **Page below:** pale sand paper, sea-coloured footer with a wave edge.

### fair: warm, flat and friendly

- **Composition:** two trees frame the picture. A ghost layer in the middle (windmill, big top, fence) is only slightly darker than the sky. Characters are small, round and faceless-simple. The title sits between the trees.
- **Colour:** everything lives in the middle of the value range; no black, no pure white. Orange appears in a few small places. Dark brown lettering.
- **Good for:** events, food, crafts, children, community, shops.
- **Page below:** the grass ends in a zigzag hem over dark soil, and the soil holds the next section.

### dusk: silhouettes and haze

- **Composition:** one object against a glowing gradient. Ridges step from haze to near-black, front trees are pure silhouette with ragged horizontal boughs. Dark title in the sky, or light title in the ground.
- **Colour:** teal to pale green in 20 dithered steps. One warm light, such as a lit window, is the only warm colour and becomes the button.
- **Good for:** apps and dashboards, outdoor and field tools, mystery, documentaries.
- **Page below:** the black-green ground simply continues as the app background.

### orbit: deep night

- **Composition:** a huge subject at the top that loses its dark side into the sky, tiny characters on the ground line, black below. The title sits in the black as outlined letters.
- **Colour:** black to electric blue, blended in horizontal scanlines near the horizon. Coloured four-point stars used two or three times. Yellow lettering.
- **Good for:** music, launches, developer tools, games, late-night anything.
- **Page below:** black, with blue-violet panels.

## Making a new mood

Start from the scene, not from a palette generator.

1. **Place and hour** decide the sky: three or four stops from the top down. Pick neighbours in hue (plum, magenta, coral, peach), so that the middle steps stay clean.
2. **Ground** is the darkest or most solid tone at the bottom of the scene. It becomes `--ground`.
3. **Far layers** are `mix(objectColour, skyAtThatHeight, 0.5 to 0.8)`.
4. **Ramps:** for each material choose light, middle and shade. From middle to light, turn the hue 10 to 20 degrees toward yellow. From middle to shade, turn it toward blue or purple and lower the lightness clearly; two tones that are hard to tell apart are one tone wasted.
5. **Accent:** one colour that the rest of the picture does not contain. Put it on the subject and on the main button.

Then fill the tokens. Copy this block and change the values:

```css
[data-mood="dawn"] {
  color-scheme: dark;            /* or light */
  --paper: #1f1733;              /* panels and page */
  --paper-2: #33264a;            /* tinted fills, quiet buttons, selected tab */
  --ink: #fff1c9;                /* text: 4.5:1 on both papers */
  --mute: #d3b3ba;               /* secondary text and field borders: 4.5:1 too */
  --line: #6d3a62;               /* rules and panel edges, decorative */
  --accent: #f3a872;             /* main button */
  --accent-lip: #a8573f;         /* its front edge: darker, turned toward red or blue */
  --on-accent: #1f1024;          /* text on accent: 4.5:1 */
  --ground: #140f26; --on-ground: #fff1c9; --on-ground-mute: #d3b3ba;
  --good: #a9d68c; --bad: #ff9c93;   /* 4.5:1 against --paper, both ways round */
  --focus: #ffffff;              /* focus ring: 3:1 on paper and ground */
}
```

In light moods an orange or yellow accent will not reach 3:1 against pale paper. Use it as a fill with dark text and a dark lip, as `fair` does, and never as a text colour.

`examples/bakery` in the repository is a complete fifth mood with its own scene.

## Layouts

- **Poster:** full first screen, title in the sky, content on the ground below. The default for a public page.
- **Ground title:** the scene ends in black at about 70 percent and the title overlaps that black with a negative margin. Good for long names and for players or forms that belong to the title.
- **Side sky:** title left, subject right of centre at about two thirds. Keep the left side's skyline low.
- **Strip:** a scene of 60 to 100 cells high on top of an app, with one or two live figures set in its sky.
- **Spot:** a 48 to 96 cell sprite on plain paper, for empty states, errors and confirmations.

On phones give the scene more height, not less. The words stack up and need the sky, so 780 to 860px is normal for a poster with a button.
