import type { SiteConfig } from '../components/site/types';

// The words on the website, and what the product does while people scroll. The product itself is in product.config.ts.
export const siteConfig: SiteConfig = {
  url: 'https://3d-product-website-five.vercel.app', // the live demo: change this to your own address before you publish
  title: 'Dome lamp: a desk lamp with a lift-off shade',
  description: 'Look round the Dome desk lamp in 3D. Try six shade colours and five metal finishes, and lift the shade off to see how it fits together.',
  shareImage: { src: '/share.jpg', alt: 'The Dome lamp: a red dome shade on a leaning brass stem' },
  action: 'Make it yours',

  scenes: [
    {
      title: 'Dome lamp',
      text: 'A desk lamp with a shade that lifts off in one move. Scroll to take it apart, then pick your own colours.',
      pose: { azimuth: 24, polar: 78 },
    },
    {
      title: 'The shade just lifts off',
      text: 'It rests on a wire ring, with nothing to unscrew. Changing a bulb or wiping off the dust takes a few seconds.',
      tint: 'bottle',
      detached: ['shade'],
      pose: { azimuth: -28, polar: 82 },
    },
    {
      title: 'Dim it from the base',
      text: 'A knurled dial sits at the front edge, where your hand already is. The base is domed so the metal always catches some light.',
      tint: 'cobalt',
      finish: 'copper',
      pose: { azimuth: 30, polar: 62, zoom: 1.9, look: [-0.02, -0.48, 0.05] },
    },
    {
      title: 'Thirty ways to look',
      text: 'Six shade colours and five base finishes, and each one goes with all the others.',
      tint: 'butter',
      finish: 'nickel',
      pose: { azimuth: 62, polar: 86 },
    },
  ],

  configurator: {
    title: 'Make it yours',
    description: 'Drag to turn the lamp. Pick a shade and a base, and lift the shade off to look inside.',
  },

  details: {
    title: 'The details',
    text: 'Measured from the 3D model.',
    rows: [
      { label: 'Height', value: '30 cm' },
      { label: 'Shade', value: '20 cm across' },
      { label: 'Base', value: '15 cm across, on a rubber foot' },
      { label: 'Light', value: 'One bulb, with a dimmer dial' },
      { label: 'Shade colours', value: 'Tomato, bottle, cobalt, butter, chalk, plum' },
      { label: 'Base finishes', value: 'Brass, nickel, copper, black, white' },
    ],
  },

  questions: {
    title: 'Questions',
    items: [
      { question: 'Is this a real lamp?', answer: 'No. It is a sample product for an open-source website template, and it is not for sale.' },
      { question: 'Can I show my own product instead?', answer: 'Yes. Add your 3D model as a .glb file, then edit two config files: one for the product and one for the words on this page.' },
      { question: 'Does it work on a phone?', answer: 'Yes. Swipe sideways to turn the product, and up or down to scroll the page.' },
    ],
  },

  footer: 'Open source under the MIT License. Made by Yousuf Hassan. Studio lighting from Poly Haven (CC0).',
  theme: { paper: '#f3f5f4', ink: '#101312' },
};
