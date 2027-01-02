import type { ProductConfig } from './types';

// Example for a .glb model. Rename every target and node to match your own file.
// Every field is explained in types.ts.
export const productConfig: ProductConfig = {
  name: '3D product configurator',
  description: 'Drag to turn it. Swap the tint, change the finish, or lift the cover off to see how it attaches.',

  model: { url: '/models/product.glb' },
  // 70/20/10: one main backdrop, a second for tints that would sink into it, and one accent for the buttons.
  background: '#1f4a52',
  accent: '#cc3b20',

  finishes: {
    label: 'Body finish',
    targets: ['Body'],
    defaultId: 'black',
    options: [
      { id: 'black', label: 'Matte black', color: '#121314', roughness: 0.44, metalness: 0.25 },
      { id: 'graphite', label: 'Graphite', color: '#565a60', roughness: 0.38, metalness: 0.55 },
      { id: 'emerald', label: 'Emerald', color: '#0f5b40', roughness: 0.36, metalness: 0.3 },
      { id: 'champagne', label: 'Champagne', color: '#c9a96e', roughness: 0.28, metalness: 0.85 },
    ],
  },

  tints: {
    label: 'Cover tint',
    targets: ['CoverTint'],
    swapPart: 'cover',
    defaultId: 'smoke',
    options: [
      { id: 'clear', label: 'Clear', color: '#dfe8e8', opacity: 0.14, background: '#1f4a52' },
      { id: 'smoke', label: 'Smoke', color: '#171b19', opacity: 0.85, background: '#7d4310' },
      { id: 'blue', label: 'Blue', color: '#1b74d1', opacity: 0.62, background: '#7d4310' },
      { id: 'green', label: 'Green', color: '#12905f', opacity: 0.62, background: '#7d4310' },
      { id: 'yellow', label: 'Yellow', color: '#e9b41b', opacity: 0.62, background: '#1f4a52' },
      { id: 'red', label: 'Red', color: '#d23b30', opacity: 0.62, background: '#1f4a52' },
    ],
  },

  parts: [
    {
      id: 'cover',
      detachLabel: 'Lift the cover off',
      attachLabel: 'Snap the cover on',
      nodes: [
        { name: 'CoverLeft', offset: [-0.07, 0.08, 0.38] },
        { name: 'CoverRight', offset: [0.07, 0.08, 0.38] },
      ],
      reveal: ['Seats'],
      transition: { type: 'snap', liftMs: 340, snapMs: 420 },
    },
  ],

  camera: {
    fov: 20,
    azimuth: 29,
    polar: 82,
    minPolar: 35,
    maxPolar: 100,
    minDistance: 0.6,
    maxDistance: 1.35,
    margin: 1.14,
  },

  lighting: {
    hdri: '/hdri/studio.hdr',
    environmentIntensity: 0.6,
    lights: [
      { color: '#fff4e6', intensity: 3.2, position: [-2, 3, 2] }, // key
      { color: '#1f4a52', intensity: 1.6, position: [-3, -2, -1], tracksBackdrop: true }, // fill from the room
      { color: '#ffffff', intensity: 3, position: [1, 4, -3] }, // rim, so dark finishes keep their shape
      { color: '#ffffff', intensity: 1.6, position: [4, 0, 0.5] }, // side edge
    ],
  },

  idleFloat: true,
  shadow: true,
};
