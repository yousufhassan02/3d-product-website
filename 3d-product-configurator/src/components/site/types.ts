import type { Pose } from '../configurator/types';

/** What the 3D product does on one screen of the story. */
export interface Look {
  /** Ids from the product config. Leave out to show the default. */
  finish?: string;
  tint?: string;
  /** Ids of parts that are off the product in this scene. */
  detached?: string[];
  pose: Pose;
}

/** The first screen: the product in the middle, with a slogan that starts above it and ends below it. */
export interface Opening extends Look {
  /** The two halves of one sentence. Two to four short words each. */
  slogan: [string, string];
  text: string;
}

/** One screen of the story after the opening. The 3D product changes to match while the visitor scrolls. */
export interface Scene extends Look {
  title: string;
  text: string;
}

export interface SiteConfig {
  /** The address the site will live at, such as https://example.com. Turns on canonical links and the sitemap. */
  url?: string;
  /** The browser tab and the search result. Say what the product is, in the words people search for. */
  title: string;
  description: string;
  /** Shown when somebody shares the link. A file in /public, 1200 x 630. */
  shareImage: { src: string; alt: string };
  /** The button in the header and on the first screen. It leads to the configurator. */
  action: string;
  /** The name in the top left corner. Defaults to the product's name. */
  brand?: string;
  opening: Opening;
  /** The screens after the opening. One to four work well. */
  scenes: Scene[];
  configurator: { title: string; description: string };
  /** Facts about the product. Only write what is true. */
  details?: { title: string; text?: string; rows: { label: string; value: string }[] };
  questions?: { title: string; items: { question: string; answer: string }[] };
  footer: string;
  /** Backdrop of the page below the configurator, as #rrggbb. Keep it dark: the text on it is white. */
  background: string;
}
