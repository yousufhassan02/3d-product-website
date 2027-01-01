import type { Transition } from './types';

/** Travel of one part: x is 0 when attached, 1 when fully detached. */
export interface Travel {
  x: number;
  velocity: number;
  from: number;
  target: number;
  elapsed: number;
}

export const createTravel = (x: number): Travel => ({ x, velocity: 0, from: x, target: x, elapsed: Infinity });

/** Share of the remaining distance to cover in dt ms. Same motion at 30, 60 and 120 Hz. */
export const ease = (dt: number, timeConstant: number) => 1 - Math.exp(-dt / timeConstant);

/**
 * Moves a part toward `target` and returns true once it has arrived. The target can change mid-flight:
 * the part carries on from where it is. `pace` scales the time taken; 0.5 is twice as fast.
 */
export function stepTravel(s: Travel, target: number, transition: Transition, dt: number, pace = 1): boolean {
  if (target !== s.target) Object.assign(s, { from: s.x, target, elapsed: 0 });
  dt /= pace;
  s.elapsed += dt;

  if (transition.type === 'snap') {
    const away = target > s.from;
    const p = Math.min(1, s.elapsed / (away ? transition.liftMs : transition.snapMs));
    // off: fast then slow. on: slow then fast, so it lands at full speed.
    s.x = s.from + (target - s.from) * (away ? 1 - (1 - p) ** 3 : p ** 3);
    return p === 1;
  }

  if (transition.type === 'spring') {
    // Small fixed steps keep stiff springs stable when a frame is late.
    const steps = Math.max(1, Math.ceil(dt / 4)), h = dt / steps / 1000;
    for (let i = 0; i < steps; i++) {
      s.velocity += (transition.stiffness * (target - s.x) - transition.damping * s.velocity) * h;
      s.x += s.velocity * h;
    }
  } else {
    s.x += (target - s.x) * ease(dt, transition.timeConstant);
  }
  return Math.abs(target - s.x) < 0.04;
}

/** Small nod after a part lands. `since` is ms since the hit, and must be finite; the result is radians. */
export const recoil = (since: number) => Math.exp(-since / 110) * Math.sin(since / 42) * 0.07;

/**
 * Camera distance that fits a box at every azimuth. Half sizes are in scene units;
 * `polar` is in radians from straight above.
 */
export function fitDistance(half: { x: number; y: number; z: number }, fov: number, aspect: number, polar: number, margin: number) {
  const spin = Math.hypot(half.x, half.z); // widest the product gets as it turns
  const height = half.y * Math.sin(polar) + spin * Math.abs(Math.cos(polar));
  const tan = Math.tan((fov * Math.PI) / 360);
  return Math.max(height / tan, spin / (tan * aspect)) * margin + spin;
}

/** Dark or white text, whichever reads better on a #rrggbb colour. */
export function inkOn(background: string) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(background.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#101312' : '#ffffff';
}
