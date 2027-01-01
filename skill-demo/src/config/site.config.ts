import type { SiteConfig } from '../components/site/types';

// The ids in `scenes` (finish, tint, detached) must exist in product.config.ts.
export const siteConfig: SiteConfig = {
  // url: 'https://example.com', // the real address, once there is one
  title: 'Perch: a desk lamp with a lift-off shade in six colours',
  description: 'Perch is a desk lamp with a round base and a shade that lifts straight off. Turn it in 3D, choose a base finish and pick a shade colour.',
  shareImage: { src: '/share.jpg', alt: 'The Perch desk lamp with a tomato red shade and a steel base' },
  action: 'Choose yours',

  scenes: [
    {
      title: 'Perch',
      text: 'A desk lamp with a shade that sits on a ring. Nothing holds it down, so you can change it when you like.',
      pose: { azimuth: 24, polar: 82, zoom: 1.12, look: [0, 0.08, 0] },
    },
    {
      title: 'Lift the shade off',
      text: 'Take it by the knob and pull straight up. Under it are a glass globe, three thin arms and the ring the shade rests on.',
      finish: 'brass',
      tint: 'butter',
      detached: ['shade'],
      pose: { azimuth: -32, polar: 86 },
    },
    {
      title: 'One finish, foot to tip',
      text: 'The base, the dial, the stem and the knob on top all share the same finish. There are five to choose from.',
      finish: 'bronze',
      tint: 'forest',
      pose: { azimuth: 38, polar: 66, zoom: 1.9, look: [0.02, -0.52, 0.1] },
    },
    {
      title: 'The stem stands aside',
      text: 'It rises from one edge of the base and bends in under the shade, which leaves the middle of the base clear.',
      finish: 'chalk',
      tint: 'cobalt',
      pose: { azimuth: -8, polar: 88, zoom: 1.2, look: [0, 0.04, 0] },
    },
  ],

  configurator: {
    title: 'Choose yours',
    description: 'Drag the lamp to turn it. Any base goes with any shade.',
  },

  details: {
    title: 'Parts',
    rows: [
      { label: 'Base', value: 'A round disc with a ribbed dial on top' },
      { label: 'Stem', value: 'One bent tube, set to the side' },
      { label: 'Light', value: 'A frosted globe in the middle of the ring' },
      { label: 'Shade', value: 'A cone with a pale lining and a rolled rim' },
      { label: 'Base finishes', value: 'Steel, brass, bronze, black, chalk' },
      { label: 'Shade colours', value: 'Tomato, butter, forest, cobalt, bone, ink' },
    ],
  },
  questions: {
    title: 'Questions',
    items: [
      { question: 'How does the shade stay on?', answer: 'It rests on a ring around the globe. The cone gets narrower towards the top, so the shade settles into the same place each time.' },
      { question: 'Can I mix any base with any shade?', answer: 'Yes. Five finishes and six colours make 30 lamps, and you can see each of them in the 3D view.' },
      { question: 'Does the finish change the top knob too?', answer: 'Yes. The knob on the shade always matches the base.' },
    ],
  },

  footer: 'Perch is a sample product made for this page. Studio lighting from Poly Haven (CC0).',
  theme: { paper: '#eceff4', ink: '#1a1c22' },
};
