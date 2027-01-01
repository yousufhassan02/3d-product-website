import type { Pose } from '../configurator/types';

/** One screen of the opening story. The 3D product changes to match while the visitor scrolls. */
export interface Scene {
  title: string;
  text: string;
  /** Ids from the product config. Leave out to show the default. */
  finish?: string;
  tint?: string;
  /** Ids of parts that are off the product in this scene. */
  detached?: string[];
  pose: Pose;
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
  /** The first scene is the top of the page. Two to five work well. */
  scenes: Scene[];
  configurator: { title: string; description: string };
  /** Facts about the product. Only write what is true. */
  details?: { title: string; text?: string; rows: { label: string; value: string }[] };
  questions?: { title: string; items: { question: string; answer: string }[] };
  footer: string;
  /** Colours of the page below the 3D parts, as #rrggbb. */
  theme: { paper: string; ink: string };
}
