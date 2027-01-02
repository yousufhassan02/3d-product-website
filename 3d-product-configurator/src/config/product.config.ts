import type { ProductConfig } from '../components/configurator/types';

// The product: what can change, what comes off, and how it is lit. Used by the website and by /configurator.
// Not sure what a field does? Hover it in your editor: every one is documented in types.ts.
export const productConfig: ProductConfig = {
  name: 'Dome lamp',
  description: 'Drag to turn it. Choose a finish for the base and a colour for the shade, or lift the shade off to see the bulb.',

  model: { url: '/models/lamp.glb' },

  // 70/20/10: petrol on most screens, bronze behind the shades that would sink into petrol, tomato on the buttons.
  background: '#14506b',
  accent: '#cc3b20',

  finishes: {
    label: 'Base finish',
    targets: ['Body'],
    defaultId: 'brass',
    options: [
      { id: 'brass', label: 'Brass', color: '#c99b4e', roughness: 0.27, metalness: 1 },
      { id: 'nickel', label: 'Nickel', color: '#cfcdc7', roughness: 0.18, metalness: 1 },
      { id: 'copper', label: 'Copper', color: '#bd6f4c', roughness: 0.3, metalness: 1 },
      { id: 'black', label: 'Black', color: '#1b1c1e', roughness: 0.42, metalness: 0.5 },
      { id: 'white', label: 'White', color: '#e9e6de', roughness: 0.7, metalness: 0 },
    ],
  },

  // These are solid colours. Give any of them an opacity below 1 and an opacity slider appears.
  tints: {
    label: 'Shade colour',
    targets: ['ShadeColour'],
    swapPart: 'shade',
    defaultId: 'tomato',
    options: [
      { id: 'tomato', label: 'Tomato', color: '#c2331c', opacity: 1, background: '#14506b' },
      { id: 'bottle', label: 'Bottle', color: '#12463a', opacity: 1, background: '#7d4a0e' },
      { id: 'cobalt', label: 'Cobalt', color: '#1c3fae', opacity: 1, background: '#7d4a0e' },
      { id: 'butter', label: 'Butter', color: '#f0b62e', opacity: 1, background: '#14506b' },
      { id: 'chalk', label: 'Chalk', color: '#ebe7dd', opacity: 1, background: '#14506b' },
      { id: 'plum', label: 'Plum', color: '#561f3f', opacity: 1, background: '#14506b' },
    ],
  },

  parts: [
    {
      id: 'shade',
      detachLabel: 'Lift the shade off',
      attachLabel: 'Put the shade back',
      nodes: [{ name: 'Shade', offset: [0, 0.44, 0] }],
      transition: { type: 'snap', liftMs: 420, snapMs: 460 },
    },
  ],

  camera: {
    fov: 20,
    azimuth: 24,
    polar: 78,
    minPolar: 35,
    maxPolar: 100,
    minDistance: 0.6,
    maxDistance: 1.35,
    margin: 0.94, // under 1 is safe here: the fit is worked out for the nearest point of a full turn
    headroom: 0.44, // the shade lifts straight up
  },

  lighting: {
    hdri: '/hdri/studio.hdr',
    environmentIntensity: 0.6,
    lights: [
      { color: '#fff4e6', intensity: 3.2, position: [-2, 3, 2] }, // key
      { color: '#14506b', intensity: 1.6, position: [-3, -2, -1], tracksBackdrop: true }, // fill from the room
      { color: '#ffffff', intensity: 3, position: [1, 4, -3] }, // rim, so dark finishes keep their shape
      { color: '#ffffff', intensity: 1.6, position: [4, 0, 0.5] }, // side edge
    ],
  },

  idleFloat: false, // a lamp stands on its desk
  shadow: true,
};
