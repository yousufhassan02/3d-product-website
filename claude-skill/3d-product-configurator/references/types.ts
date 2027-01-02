import type { Object3D } from 'three';

/** x, y, z. Offsets are in normalised units: 1 is the distance from the product's centre to its furthest corner. */
export type Vec3 = [number, number, number];

export interface Finish {
  id: string;
  label: string;
  color: string;
  /** 0 is a mirror, 1 is chalk. Leave out to keep the model's own value. */
  roughness?: number;
  /** 0 is plastic or paint, 1 is bare metal. Leave out to keep the model's own value. */
  metalness?: number;
}

export interface Tint {
  id: string;
  label: string;
  color: string;
  /** 0 is invisible, 1 is solid. The opacity slider starts here when the tint is picked. */
  opacity: number;
  /** Backdrop that spreads from the product when this tint lands, as #rrggbb. Keep it dark: text is white. Defaults to `background`. */
  background?: string;
}

/**
 * How a part travels between attached and detached.
 * - snap: eases off, then speeds up until it hits, the way a magnet does.
 * - spring: physical spring, may overshoot. damping near 2 * sqrt(stiffness) stops the bounce.
 * - lerp: exponential ease with no fixed end. timeConstant is the ms to cover 63% of the way.
 */
export type Transition =
  | { type: 'snap'; liftMs: number; snapMs: number }
  | { type: 'spring'; stiffness: number; damping: number }
  | { type: 'lerp'; timeConstant: number };

export interface SnapPart {
  id: string;
  /** Button text while the part is on, and while it is off. */
  detachLabel: string;
  attachLabel: string;
  /** Object names in the model, each with where it goes when detached. */
  nodes: { name: string; offset: Vec3; /** Degrees, about the node's own origin. */ rotation?: Vec3 }[];
  /** Object names that only show while the part is off, such as magnets or screws. */
  reveal?: string[];
  attachedByDefault?: boolean;
  transition: Transition;
}

export interface StudioLight {
  color: string;
  intensity: number;
  position: Vec3;
  /** Takes on the backdrop colour, so the product looks lit by the room it stands in. */
  tracksBackdrop?: boolean;
}

/** A fixed camera, for a page that directs the view itself. Angles are in degrees, as in `camera`. */
export interface Pose {
  azimuth: number;
  polar: number;
  /** 1 fits the whole product; 2 is twice as close. */
  zoom?: number;
  /** The point to look at, in normalised units from the product's centre. */
  look?: Vec3;
}

/** The part of a wide stage the product should fill, as shares of it. `center` counts from the top left. */
export interface Framing {
  center: [number, number];
  size: [number, number];
}

export interface ProductConfig {
  name: string;
  description: string;
  /** A .glb/.gltf in /public, or a function that builds the model with three.js. `rotation` is in degrees. */
  model: { url: string; rotation?: Vec3 } | { build: () => Object3D; rotation?: Vec3 };
  /** Backdrop colour used when a tint does not set its own, as #rrggbb. Keep it dark: the text on it is white. */
  background: string;
  /** The one bright colour, as #rrggbb. Only the buttons use it, with white text, so they stand out on every screen. */
  accent: string;
  /** `targets` are material names or object names in the model. */
  finishes: { label: string; targets: string[]; options: Finish[]; defaultId: string };
  tints?: {
    label: string;
    targets: string[];
    options: Tint[];
    defaultId: string;
    /** Part that lifts off and snaps back when the tint changes. Leave out to blend the colour in place. */
    swapPart?: string;
  };
  parts: SnapPart[];
  camera: {
    fov: number;
    /** Starting angle in degrees. Azimuth 0 is the front; polar 90 is level, 0 is straight above. */
    azimuth: number;
    polar: number;
    minPolar: number;
    maxPolar: number;
    /** Zoom limits, as multiples of the distance that fits the whole product. */
    minDistance: number;
    maxDistance: number;
    /** 1 touches the edges of the stage; higher leaves more room. */
    margin: number;
    /** Extra room above the product for a part that lifts straight up, in normalised units. */
    headroom?: number;
  };
  lighting: { hdri: string; environmentIntensity: number; lights: StudioLight[] };
  /** A slow hover while nobody is touching the product. */
  idleFloat: boolean;
  /** A soft shadow under the product. */
  shadow: boolean;
}
