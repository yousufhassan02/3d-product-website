# 3D Product Website and Configurator

**Turn any `.glb` into a whole product website, with a live 3D configurator in it, by editing two files.** The product turns, changes colour and comes apart as people scroll, and then they get to play with it themselves. Next.js, TypeScript and React Three Fiber. Free under the MIT License.

![The website: a desk lamp turns, lifts its shade off and changes colour while the page scrolls, then a visitor picks colours in the configurator](docs/demo.gif)

<!-- VIDEO SLOT: edit this file on github.com and drag docs/demo.mp4 in here. GitHub uploads it and shows a player. -->

## Features

- **A whole website.** Scroll story, configurator, details, questions and footer, in [`src/config/site.config.ts`](src/config/site.config.ts). Each story scene sets the colours, the parts that are off and the camera view.
- **A first screen with a slogan.** The product stands in the middle, and one sentence starts top left and ends bottom right.
- **A backdrop that moves.** Folds of silk, a floor and wandering light, drawn in one small WebGL shader and coloured by the product. It levels off before white text gets hard to read, and stands still for people who prefer reduced motion.
- **Three colours, 70/20/10.** One main colour on most screens, a second behind some, and one `accent` for the buttons.
- **Or only the configurator.** It also runs full screen at `/configurator`, and drops into any React page.
- **Easy to find.** All text is in the HTML before any 3D loads, with a title, a description, a share picture and `Product` data for search engines. Add your address and you get canonical links and a sitemap.
- **One product file.** Model, finishes, tints, moving parts, camera and lights all live in [`src/config/product.config.ts`](src/config/product.config.ts), fully typed.
- **Snap-on and lift-off parts.** Magnet-style snap, physical spring or smooth lerp, chosen per part. Click mid-animation and it carries on from where it is.
- **Colour swaps with weight.** The part lifts, changes colour at the top, snaps back, and the new colour spreads out from the product on the hit.
- **Studio lighting.** One local HDRI plus key, fill, rim and side lights, so matte black still has edges.
- **A camera that behaves.** The product is fitted to any screen shape, with limits on angle and zoom and no panning.
- **Works with your model as it is.** Any size, any units, any pivot. It is centred and scaled for you, and a misspelt part name logs the real ones.
- **Built for phones.** 3D loads only when it is about to be seen, with a capped pixel ratio, resolution that drops once if frames are slow, no rendering off screen, and a page that still scrolls.
- **Accessible.** Native radio buttons and sliders, arrow keys to turn the product, reduced motion respected, and a clear message when WebGL is missing.

## Quick start

You need Node 22.18 or newer.

```bash
git clone https://github.com/yousufhassan02/3d-product-website.git
cd 3d-product-website/3d-product-configurator
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the website, or [/configurator](http://localhost:3000/configurator) for the configurator alone.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build |
| `npm test` | Checks the motion maths, and that every name in your configs exists |
| `npm run typecheck` | TypeScript only |
| `npm run build:model` | Rebuilds the sample model from code |

## Use your own model

### 1. Prepare the `.glb`

In Blender or any other 3D tool:

- Give each surface you want to recolour **its own material**, with a clear name such as `Body`.
- Make each part that moves **its own object**, such as `Lid`. Group several pieces under one parent to move them together.
- Keep base colours light. A finish colour multiplies the texture, so a dark texture stays dark.

Export as glTF Binary into `public/models/`.

### 2. Point the config at it

```ts
model: { url: '/models/my-product.glb' }, // in src/config/product.config.ts
```

If it faces the wrong way, add `rotation: [0, 180, 0]` (degrees).

### 3. Define finishes

`targets` are material names. Object names work too.

```ts
finishes: {
  label: 'Body finish',
  targets: ['Body'],
  defaultId: 'black',
  options: [
    { id: 'black', label: 'Matte black', color: '#121314', roughness: 0.44, metalness: 0.25 },
    { id: 'brass', label: 'Brass', color: '#c9a96e', roughness: 0.28, metalness: 0.85 },
  ],
},
```

### 4. Define tints

Tints are the main colour choice, and each can bring its own page background. Keep backgrounds dark, because the text on them is white (`npm test` checks this). `opacity` runs from 0 (invisible) to 1 (solid). If any of them is below 1, people also get an opacity slider. Remove `tints` if finishes are enough.

```ts
tints: {
  label: 'Cover tint',
  targets: ['CoverTint'],
  swapPart: 'cover', // lifts and snaps back on each change; leave out to blend in place
  defaultId: 'smoke',
  options: [
    { id: 'smoke', label: 'Smoke', color: '#171b19', opacity: 0.85, background: '#7d4310' },
    { id: 'blue', label: 'Blue', color: '#1b74d1', opacity: 0.62, background: '#1f4a52' },
  ],
},
```

### 5. Define moving parts

Each part gets its own button. Offsets are in units of the product's size, so they do not depend on how the model was exported: 1 is the distance from its centre to its furthest corner. Start between 0.2 and 0.5.

```ts
parts: [
  {
    id: 'cover',
    detachLabel: 'Lift the cover off',
    attachLabel: 'Snap the cover on',
    nodes: [{ name: 'Cover', offset: [0, 0.08, 0.4], rotation: [0, 0, 0] }],
    reveal: ['Magnets'], // optional: objects that only show while the part is off
    transition: { type: 'snap', liftMs: 340, snapMs: 420 },
  },
],
```

| Transition | Feels like | Settings |
| --- | --- | --- |
| `snap` | A magnet: eases off, speeds up into contact | `liftMs`, `snapMs` |
| `spring` | Something flexible | `stiffness: 170`, `damping: 18`. More damping means less bounce |
| `lerp` | A calm slide | `timeConstant: 170` (ms) |

### 6. Write the website

Open [`src/config/site.config.ts`](src/config/site.config.ts) and replace the text. `opening` is the first screen:

```ts
opening: {
  slogan: ['Lift the lid', 'on light.'], // top left, then bottom right below the product
  text: 'The Dome desk lamp has a shade that lifts off in one move.',
  pose: { azimuth: 24, polar: 80, look: [0, 0, 0] },
},
```

The top left corner shows the product's name, or `brand` if you set it. A scene after the opening looks like this:

```ts
{
  title: 'The shade just lifts off',
  text: 'It rests on a wire ring, with nothing to unscrew.',
  tint: 'bottle',          // ids from product.config.ts
  finish: 'brass',
  detached: ['shade'],
  pose: { azimuth: -28, polar: 82 }, // where the camera stands, in degrees
},
```

For a close-up, add `zoom: 2` and `look: [0, -0.4, 0]` to the pose. `look` uses the same units as part offsets.

Then replace `public/share.jpg` (1200 x 630, a screenshot of the first screen works well) and `src/app/icon.svg`.

### 7. Check it

```bash
npm test
```

Every field is documented in [`configurator/types.ts`](src/components/configurator/types.ts) and [`site/types.ts`](src/components/site/types.ts).

## Before you publish

Set `url` in `site.config.ts` to your real address. Search engines need it for the canonical link and the sitemap, and link previews need it to find the share picture.

## How it fits together

```
src/
├── config/product.config.ts      the product: you edit this
├── config/site.config.ts         the website: you edit this
├── app/                          Next.js pages, font, sitemap and robots
├── components/site/              the website around the configurator
│   ├── ProductSite.tsx           header, sections and footer
│   └── Story.tsx                 changes the product as the page scrolls
└── components/configurator/      framework-light: copy this folder into any React 19 app
    ├── Configurator.tsx          selection state and backdrop colour
    ├── LivingBackdrop.tsx        the moving room behind every page
    ├── LazyScene.tsx             loads the 3D when it is needed, handles errors
    ├── SceneCanvas.tsx           lights, camera limits, adaptive resolution
    ├── ConfigurableModel.tsx     loads the model, animates finishes, tints and parts
    ├── ConfiguratorUI.tsx        controls generated from the config
    ├── motion.ts                 transitions and camera fitting, without React
    ├── types.ts                  the config's types
    └── configurator.css          layout and controls
```

What the visitor picks is React state. Where things are right now lives in refs and moves toward it each frame, so any click can interrupt any animation without re-rendering React.

## Good to know

- Draco-compressed models work, but the decoder is downloaded from a Google CDN on first use. To self-host it, call `useGLTF.setDecoderPath('/draco/')`.
- React Three Fiber logs one `THREE.Clock` deprecation warning. It is harmless and comes from the library.
- To put the configurator in a page of your own, pass `section={{ id, title, description }}` to `Configurator`. The mouse wheel then scrolls the page instead of zooming.

## Contributing

Issues and pull requests are welcome. Please run `npm test` and `npm run typecheck` first.

## Credits

Made by **Yousuf Hassan**. The sample lamp is built in code by [`scripts/build-demo-model.mjs`](scripts/build-demo-model.mjs). The studio HDRI is from [Poly Haven](https://polyhaven.com) (CC0).

## License

[MIT](LICENSE)
