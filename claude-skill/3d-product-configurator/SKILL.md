---
name: 3d-product-configurator
description: Build a complete 3D product website, or only an interactive 3D product configurator, with Three.js, React Three Fiber and TypeScript. The website opens with the product centred between two halves of a slogan over a moving, lit backdrop, then a scroll story where the product turns, changes colour and comes apart, then a live configurator, details, questions and search-ready HTML. The configurator switches materials, colours and see-through tints and lifts parts off under studio lighting. Use this skill whenever the user asks for a product website, product page or landing page for a physical product, a 3D product viewer, a product customizer, a "build your own" page, a colour or material picker on a 3D model, an exploded or snap-on 3D assembly, or a page around a .glb or .gltf file, even if they never say 3D or configurator.
license: MIT
---

# 3D product website and configurator

Build a product website, or a configurator on its own, where typed config objects describe the product and the page, and a small set of components renders them. The reference files are tested and work together. Copy them and write the config; do not rewrite the engine from memory, because most of its lines exist to prevent a specific bug listed below.

## Which one to build

- **A website, page or landing page for a product:** build the whole site (`ProductSite`). The configurator is one of its sections.
- **Only a configurator, viewer or customizer, or a piece for an existing page:** build `Configurator` alone and skip the website steps.

## Workflow

1. **Find out what the product is made of.** You need a model, the materials that change, and the parts that move.
   - With a `.glb`: list its real names before writing the config.
     ```bash
     node -e "const b=require('fs').readFileSync(process.argv[1]);const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));console.log('nodes',j.nodes.map(n=>n.name));console.log('materials',(j.materials||[]).map(m=>m.name))" public/models/product.glb
     ```
   - Without a model: build one from three.js geometry (see "Models built in code"). Say plainly that it is a stand-in the user can replace with a `.glb`.
2. **Set up the app.** In an existing React 19 app, add the packages. Otherwise create a Next.js TypeScript app first.
   ```bash
   npm install three @react-three/fiber @react-three/drei
   npm install -D @types/three
   ```
   Keep `three` and `@types/three` on the same minor version. Check the React range in `npm view @react-three/fiber peerDependencies` before choosing a React version.
3. **Copy the files.** Copy the files directly inside `references/`, except the two `*.config.example.ts`, into `src/components/configurator/`. For a website, also copy `references/site/` to `src/components/site/`; the two folders must sit side by side. Copy `assets/studio.hdr` to `public/hdri/studio.hdr`.
4. **Write `src/config/product.config.ts`** from `references/product.config.example.ts`. Its type import becomes `'../components/configurator/types'` in that folder. `types.ts` documents every field.
5. **For a website, write `src/config/site.config.ts`** from `references/site.config.example.ts` (type import: `'../components/site/types'`). See "The website" below.
6. **Render it.**
   - Website: `<ProductSite site={siteConfig} product={productConfig} />`.
   - Configurator alone: `<Configurator config={productConfig} />` fills the page. Children become the footer; credit the HDRI there ("Studio lighting from Poly Haven, CC0").
   - Configurator inside a page you already have: add `section={{ id, title, description }}`. It becomes a `<section>` with an `<h2>`, and the mouse wheel scrolls the page instead of zooming.
7. **Check it in a browser** with the checklist at the end.

## The website

`ProductSite` renders, in order: a header, the scroll story, the configurator, the details, the questions and a footer. `details` and `questions` are optional.

**The opening** is the first screen. The product stands in the middle, and a slogan starts top left and ends bottom right below it. The product or brand name (`brand`) is in the top left corner and the links are top right. A short text and the button sit bottom left.

- The slogan is one sentence in two halves of two to four short words, about what makes this product different ("Lift the lid / on light."). It is the page's `<h1>`, so name the product in `opening.text` and in `title`.
- Nothing may cover the slogan. Check 390, 768, 1024 and 1440 px wide; if a wide product reaches the letters, lower `WIDE[0].size` in `Story.tsx` or `pose.zoom`.
- `look: [0, 0, 0]` centres the product itself. Without it, the camera centres the product together with its `headroom`.

**The backdrop** is never a flat colour. `LivingBackdrop` draws folds of silk, a soft floor line and light that wanders across both, on one fixed canvas behind the whole page. The product's name also drifts past in giant letters on every screen except the opening. Each section says what it wants with `data-backdrop="#rrggbb"`, and `data-backdrop-words` for the letters. Sections you add should carry both and keep their own background transparent.

**The story** is a list of scenes after the opening. The product stays on screen while the text scrolls, and each scene sets a finish, a tint, the parts that are off, and a camera pose. The backdrop takes the background colour of the scene's tint. Backdrops must be dark, because all text is white: `inkOn(color)` from `motion.ts` has to return `#ffffff`.

**Colour follows 70/20/10.** Two main colours and one accent for the whole site, never a new colour per scene:

- **70%** one deep main colour: `background` in both configs, and the backdrop of most tints.
- **20%** a second main colour, taken from the product's own material where possible (the lamp's brass becomes a bronze). Use it as the backdrop of tints that would sink into the first colour, on one or two scenes.
- **10%** one bright `accent`, only on buttons, and matched to the product's default tint so the product and the button answer each other. White text has to be readable on it.

**Scenes:**

- One to four scenes.
- Give each scene one idea the 3D view can show: the part that comes off, a close-up of a real feature, the range of colours.
- `pose.zoom` above 1 moves in on `pose.look`, a point in the same normalised units as part offsets. After setting a close-up, take a screenshot and adjust it: the feature should sit beside the text on wide screens and above it on phones.
- Start scenes from different sides. The camera swings between them, and that movement is most of the effect.

**The words.** Write plain, specific copy for this product. Take facts from the user or from the model. Never make up measurements, materials, prices, reviews, awards or stock levels; ask for them, leave the row out, or mark the page as a sample. Do not add a shop button or a sign-up form unless the user asks for one.

**Being found.** All text is in the HTML before any 3D loads. Keep it that way, and set up the page around it:
- `title` and `description` from the site config, Open Graph tags with `shareImage` (1200 x 630; a screenshot of the first screen works well), and one `<h1>`, which the slogan already provides.
- `Product` JSON-LD with name, description and image. No offers or ratings unless they are real.
- Once the user gives the real address: canonical link, `sitemap.xml` and `robots.txt`.

In Next.js, use `metadata` in the layout, plus `sitemap.ts` and `robots.ts`. With `model: { build }`, render `ProductSite` from a small `'use client'` file and keep `metadata` in the server layout; the text is still rendered on the server. A client-only setup such as Vite sends an empty page to crawlers, so prefer Next.js for a new website.

**Making it look like the product's own.** Pick a font and the three colours that suit the product, and edit `site.css` freely. Keep the sticky stage and the `min-height` of the scenes, because the story depends on them.

## The files

| File | Job |
| --- | --- |
| `types.ts` | `ProductConfig` and its parts. Read this first. |
| `motion.ts` | Frame-rate independent easing, the snap, spring and lerp transitions, camera fitting. No React, easy to test. |
| `ConfigurableModel.tsx` | Loads and normalises the model, then animates finishes, tints and parts. |
| `SceneCanvas.tsx` | Canvas, lighting rig, camera bounds, keyboard turning, adaptive resolution. |
| `ConfiguratorUI.tsx` | Swatches, opacity slider and part buttons, all generated from the config. |
| `LazyScene.tsx` | Loads three.js only when a scene is about to be seen. Shows the loading and error messages. |
| `Configurator.tsx` | Holds the selection and the backdrop colour. Import this one for a configurator. |
| `LivingBackdrop.tsx` | The moving room behind the page, in plain WebGL so it does not wait for three.js. |
| `configurator.css` | Layout and controls, all under `.pc`. Restyle it to fit the product. |
| `site/types.ts` | `SiteConfig`, `Opening` and `Scene`. |
| `site/ProductSite.tsx` | The whole website. Import this one for a site. |
| `site/Story.tsx` | Picks the scene from the scroll position and passes it to the 3D view. |
| `site/site.css` | Layout of the website, all under `.ps`. |

## State: two layers

- **What the visitor chose** (`finishId`, `tintId`, `opacity`, `attached`) is React state in `Configurator`. It changes on clicks.
- **Where things are right now** (part travel, current colour, swap phase) lives in refs and changes inside `useFrame`. Setting React state there re-renders the tree 60 times a second.

Each frame moves the second layer toward the first. That is why any click can interrupt any animation: nothing is queued, only the target changes.

## Lighting rig

ACES filmic tone mapping (the Canvas default), one studio HDRI at intensity 0.6, and four directional lights. The HDRI supplies reflections and the lights supply shape. With an HDRI alone, dark and matte products turn into flat silhouettes.

| Light | Colour | Intensity | Position | Why |
| --- | --- | --- | --- | --- |
| Key | `#fff4e6` | 3.2 | -2, 3, 2 | Warm, high, front left |
| Fill | backdrop colour | 1.6 | -3, -2, -1 | From below; `tracksBackdrop` ties the product to the page |
| Rim | `#ffffff` | 3 | 1, 4, -3 | From behind; keeps edges readable on dark finishes |
| Side | `#ffffff` | 1.6 | 4, 0, 0.5 | Draws the right edge |

Load the HDRI from your own `/public`. Drei's `preset` names fetch from a third-party CDN and are not meant for production.

## Camera

- **fov 20.** A long lens keeps proportions honest. Wide angles bulge a small product.
- **Fit by calculation.** `fitDistance` uses the widest silhouette over a full turn, so nothing is cropped at any angle or stage shape. On resize it rescales the current distance, which keeps the visitor's angle and zoom.
- **Limits.** Polar 35 to 100 degrees and 0.6 to 1.35 times the fitted distance. Turn off panning, or visitors lose the product.
- **Damping 0.08.** `margin` near 1.14 leaves room for a detached part. Raise it if a part leaves the stage. For a part that lifts straight up, set `headroom` to its offset instead.
- **Colours in configs** for backdrops and themes are written as `#rrggbb`; the text colour is worked out from them.

## Motion

Use elapsed time everywhere. `x += (target - x) * 0.1` runs twice as fast on a 120 Hz screen; `x += (target - x) * (1 - Math.exp(-dt / tau))` does not.

- **Blends** (colour, roughness, metalness, opacity): time constant 170 ms.
- **`snap`**: lift with ease-out cubic over 340 ms, attach with ease-in cubic over 420 ms. The part speeds up until it hits, which is what makes it feel magnetic. UI elements should ease out, but a magnet does not.
- **`spring`**: for flexible or hinged parts. Start at stiffness 170, damping 18. Integrate in fixed 4 ms steps, or a late frame makes it explode.
- **`lerp`**: for calm slides with no impact.
- **Tint swap**: the part lifts to 0.8 at double speed, changes colour at the top, then snaps back. The backdrop changes on the landing, so the hit appears to cause it.
- **Landing**: a nod of `exp(-t/110) * sin(t/42) * 0.07` radians.
- **Backdrop**: the colour near the product follows in 150 ms and the far edges in 480 ms, so it spreads outward and can be interrupted.
- **Reduced motion**: parts and colours change at once, with no hover or nod, and the backdrop stands still.

Offsets use normalised units (1 is the distance from the centre to the furthest corner), so the same config works whether the model was exported in millimetres or metres. Useful range: 0.2 to 0.5.

## Materials

- Colour multiplies the texture. If a part has a dark base colour texture, make that texture light or remove it, or every finish looks muddy.
- Give each finish its own `roughness` and `metalness`. Colour alone makes metal look like paint.
- With every tint at `opacity: 1` the part is an ordinary solid surface and the slider is hidden.
- For see-through parts use `transparent`, `opacity` and `depthWrite: false`. Avoid `transmission`: it renders the scene a second time each frame and is slow on phones.
- Targets are material names first, then object names. Give each changeable surface its own material in the 3D tool.

## Models built in code

`model` also takes `{ build: () => Object3D }`. Name every moving node and every changeable material, because the config finds them by name. A function cannot pass from a server component to a client one, so render it from a `'use client'` file.

```ts
export function buildLamp() {
  const lamp = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ name: 'Body' });
  const shade = new THREE.Mesh(shadeGeometry, new THREE.MeshStandardMaterial({ name: 'Shade' }));
  shade.name = 'ShadePart'; // the config's parts[].nodes[].name
  lamp.add(new THREE.Mesh(baseGeometry, body), shade);
  return lamp;
}
```

Bevel every edge (`RoundedBoxGeometry`, or `ExtrudeGeometry` with a bevel). Sharp edges catch no light and are the main reason coded models look fake.

## Bugs this code already avoids

- **Colours leak between products.** `useGLTF` caches the scene. Clone it and its materials before changing anything.
- **Parts fly in odd directions.** glTF hierarchies are often rotated or scaled. Offsets are converted into the parent's axes.
- **A name is never found.** GLTFLoader replaces spaces with underscores and drops `[].:/`. Names are sanitised before comparing, and a miss logs every name in the model.
- **The model disappears with no error.** One `NaN` in a transform hides it. `Infinity` as a start time does this, because `Math.sin(Infinity)` is `NaN`.
- **The page cannot scroll on phones.** OrbitControls sets `touch-action: none`. The CSS restores `pan-y`, so sideways turns the product and vertical scrolls the page. Inside a longer page the `section` prop also turns wheel zoom off.
- **The shadow shows a part that is no longer there.** Drei's `ContactShadows` restarts its `frames` count on every re-render, so a click re-bakes it mid-move. The element is memoised.
- **Everything jumps after a hidden tab.** The frame delta is clamped to 34 ms.
- **Blank page without WebGL or with a wrong path.** An error boundary around the Canvas shows a message and the controls stay usable.

## Performance

- Cap pixel ratio at 2. After about 1.5 s of slow frames, drop to 1.5 once and stay there; switching back and forth flickers.
- Load three.js and create a canvas only when its stage is close to the screen. A website has two canvases, so this halves the work at the start.
- Stop the frame loop while the stage is off screen.
- Draw the backdrop at half resolution. It is soft, so nobody can tell, and it costs a quarter.
- Bake the contact shadow with `frames={1}`.
- Keep the model under about 2 MB and the HDRI at 256 to 512 px wide. To compress: `npx @gltf-transform/cli optimize in.glb out.glb --texture-compress webp --instance false --flatten false --join false --palette false --simplify false`. Leaving out those `false` flags can merge or rename the parts your config points at.

## Before you finish

- [ ] Console has no `[configurator]` warnings and no errors. (`THREE.Clock` deprecation comes from React Three Fiber.)
- [ ] Every tint, finish and part button works, including clicked quickly and mid-animation.
- [ ] Turn a full circle with a part detached: nothing is cropped.
- [ ] Check 390 and 1440 px wide, with no sideways scroll.
- [ ] Arrow keys turn the product, and the controls work by keyboard.
- [ ] With reduced motion on, changes are instant.
- [ ] The production build passes.

For a website, also:

- [ ] Scroll slowly from top to bottom and back up: every scene shows the right colours, parts and view, at 390 and 1440 px.
- [ ] The wheel and a vertical swipe scroll the page when the pointer is over the 3D view.
- [ ] The slogan, the product and the small text do not touch each other at 390, 768, 1024 and 1440 px.
- [ ] Every header link lands on its section.
- [ ] The page source contains all the text, one `<h1>`, a title and a description.
- [ ] Nothing on the page is an invented fact.
