import type { SiteConfig } from './site/types';

// Example for the product in product.config.example.ts. Replace every line of text with your own.
// The ids in `opening` and `scenes` (finish, tint, detached) must exist in the product config.
export const siteConfig: SiteConfig = {
  // url: 'https://example.com', // the real address, once there is one
  title: 'Product name: what it is, in the words people search for',
  description: 'One or two sentences for the search result. Say what it is and what the visitor can do on this page.',
  shareImage: { src: '/share.jpg', alt: 'What the picture shows' },
  action: 'Make it yours',

  // brand: 'Brand name', // the top left corner shows the product's name unless you set this

  // The first screen. The slogan is one sentence in two halves: top left, then bottom right below the product.
  opening: {
    slogan: ['First half', 'second half.'],
    text: 'Name the product and say why it is different, in one or two short sentences.',
    pose: { azimuth: 28, polar: 82, look: [0, 0, 0] },
  },

  scenes: [
    {
      title: 'The cover snaps off',
      text: 'Show the part that moves, and say what that is good for.',
      tint: 'blue',
      detached: ['cover'],
      pose: { azimuth: -28, polar: 82 },
    },
    {
      title: 'A detail worth a closer look',
      text: 'Move the camera in on one real feature.',
      finish: 'champagne',
      tint: 'green',
      pose: { azimuth: 40, polar: 74, zoom: 1.8, look: [0.35, 0, 0.2] },
    },
  ],

  configurator: { title: 'Make it yours', description: 'Drag to turn it. Pick a tint and a finish.' },

  // Optional. Leave out `details` or `questions` when there are no real facts for them.
  details: {
    title: 'The details',
    rows: [{ label: 'Material', value: 'Only what the user told you, or what the model shows' }],
  },
  questions: {
    title: 'Questions',
    items: [{ question: 'A question people really ask', answer: 'A short, true answer.' }],
  },

  footer: 'Studio lighting from Poly Haven (CC0).',
  background: '#1a3d44',
};
