import type { ProductConfig } from '../components/configurator/types';
import { buildLamp } from '../model/buildLamp';

// Every field is explained in components/configurator/types.ts.
// To use a real model, put a .glb in /public/models and set `model: { url: '/models/lamp.glb' }`,
// then point `targets` and `nodes` at the names in that file.
export const productConfig: ProductConfig = {
  name: 'Perch',
  description: 'A desk lamp with a shade that lifts off.',

  model: { build: buildLamp },
  background: '#f4b3c2',

  finishes: {
    label: 'Base finish',
    targets: ['Body'],
    defaultId: 'steel',
    options: [
      { id: 'steel', label: 'Steel', color: '#d3d7db', roughness: 0.16, metalness: 1 },
      { id: 'brass', label: 'Brass', color: '#c99a45', roughness: 0.26, metalness: 1 },
      { id: 'bronze', label: 'Bronze', color: '#8a5836', roughness: 0.3, metalness: 0.9 },
      { id: 'black', label: 'Black', color: '#17181b', roughness: 0.5, metalness: 0.2 },
      { id: 'chalk', label: 'Chalk', color: '#ebe8e1', roughness: 0.62, metalness: 0 },
    ],
  },

  tints: {
    label: 'Shade colour',
    targets: ['Shade'],
    swapPart: 'shade',
    defaultId: 'tomato',
    options: [
      { id: 'tomato', label: 'Tomato', color: '#d8331c', opacity: 1, background: '#f4b3c2' },
      { id: 'butter', label: 'Butter', color: '#f3c744', opacity: 1, background: '#27468c' },
      { id: 'forest', label: 'Forest', color: '#17523b', opacity: 1, background: '#a5d0ae' },
      { id: 'cobalt', label: 'Cobalt', color: '#1f45b5', opacity: 1, background: '#f2c14b' },
      { id: 'bone', label: 'Bone', color: '#f0ece2', opacity: 1, background: '#55283f' },
      { id: 'ink', label: 'Ink', color: '#1b1d22', opacity: 1, background: '#e9643b' },
    ],
  },

  parts: [
    {
      id: 'shade',
      detachLabel: 'Lift the shade off',
      attachLabel: 'Put the shade back',
      nodes: [{ name: 'ShadePart', offset: [0, 0.44, 0] }],
      reveal: ['Halo'], // the glow is wider than the shade's crown, so it only shows while the shade is off
      transition: { type: 'snap', liftMs: 460, snapMs: 420 },
    },
  ],

  camera: {
    fov: 20,
    azimuth: 24,
    polar: 82,
    minPolar: 35,
    maxPolar: 100,
    minDistance: 0.6,
    maxDistance: 1.35,
    margin: 1,
    headroom: 0.44, // the shade lifts straight up
  },

  lighting: {
    hdri: '/hdri/studio.hdr',
    environmentIntensity: 0.6,
    lights: [
      { color: '#fff4e6', intensity: 3.2, position: [-2, 3, 2] }, // key
      { color: '#f4b3c2', intensity: 1.6, position: [-3, -2, -1], tracksBackdrop: true }, // fill from the room
      { color: '#ffffff', intensity: 3, position: [1, 4, -3] }, // rim, so dark finishes keep their shape
      { color: '#ffffff', intensity: 1.6, position: [4, 0, 0.5] }, // side edge
    ],
  },

  idleFloat: false, // it stands on a desk
  shadow: true,
};
