import * as THREE from 'three';

/**
 * A stand-in desk lamp built from three.js geometry. Units are roughly decimetres, y is up.
 * The config finds things by these names:
 *   materials  Body (base finish), ShadeColour (shade colour)
 *   nodes      Shade (lifts off), ShadeCarrier (the wire ring the shade sits on)
 */
type Corner = [r: number, y: number, fillet?: number];

/** Outline for a turned part. Corners with a fillet are rounded, because sharp edges catch no light. */
function outline(corners: Corner[]) {
  const points: THREE.Vector2[] = [];
  corners.forEach(([r, y, fillet = 0], i) => {
    const at = new THREE.Vector2(r, y);
    const before = corners[i - 1], after = corners[i + 1];
    if (!fillet || !before || !after) return points.push(at);
    const start = new THREE.Vector2(before[0], before[1]).sub(at).setLength(fillet).add(at);
    const end = new THREE.Vector2(after[0], after[1]).sub(at).setLength(fillet).add(at);
    points.push(...new THREE.QuadraticBezierCurve(start, at, end).getPoints(5));
  });
  return points;
}

const turned = (points: THREE.Vector2[]) => new THREE.LatheGeometry(points, 80);

/** A round bar between two points. */
function bar(from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) {
  const along = to.clone().sub(from);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, along.length(), 24), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize());
  return mesh;
}

export function buildLamp() {
  const lamp = new THREE.Group();
  lamp.name = 'DeskLamp';

  const body = new THREE.MeshStandardMaterial({ name: 'Body' });
  const colour = new THREE.MeshStandardMaterial({ name: 'ShadeColour', roughness: 0.34, metalness: 0 });
  const lining = new THREE.MeshStandardMaterial({ name: 'ShadeLining', color: '#fff6e8', roughness: 0.7, emissive: '#ffb765', emissiveIntensity: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ name: 'Bulb', color: '#c9a877', roughness: 0.35, emissive: '#ffae45', emissiveIntensity: 1.5 });
  const rubber = new THREE.MeshStandardMaterial({ name: 'Rubber', color: '#191919', roughness: 0.95 });

  // Weighted base on a thin rubber foot.
  lamp.add(new THREE.Mesh(turned(outline([[0, 0], [0.7, 0], [0.7, 0.03], [0, 0.03]])), rubber));
  // The top is gently domed: a flat metal disc reflects a single spot of the studio and goes dull or black.
  const crown = (r: number) => 0.24 - 0.09 * (r / 0.71) ** 2;
  const top = Array.from({ length: 17 }, (_, i) => 0.71 * (1 - i / 16)).map((r) => new THREE.Vector2(r, crown(r)));
  lamp.add(new THREE.Mesh(turned([...outline([[0, 0.03], [0.76, 0.03, 0.015], [0.76, 0.137, 0.045], [0.71, crown(0.71)]]), ...top.slice(1)]), body));

  // Dimmer: a knurled dial near the front edge.
  const dial = new THREE.Group();
  dial.name = 'Dimmer';
  dial.position.set(0.3, crown(0.6), 0.42);
  dial.add(new THREE.Mesh(turned(outline([[0.105, 0], [0.105, 0.075, 0.014], [0, 0.075]])), body));
  const ridge = new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const mesh = new THREE.Mesh(ridge, body);
    mesh.position.set(Math.cos(a) * 0.105, 0.032, Math.sin(a) * 0.105);
    dial.add(mesh);
  }
  lamp.add(dial);

  // A straight stem that leans from the back of the base to a ball joint under the shade.
  const foot = new THREE.Vector3(-0.42, crown(0.52), -0.1), joint = new THREE.Vector3(0.12, 1.86, 0);
  lamp.add(bar(foot, joint, 0.038, body));
  const collar = new THREE.Mesh(turned(outline([[0.1, 0], [0.1, 0.045, 0.015], [0.055, 0.09, 0.015], [0, 0.09]])), body);
  collar.position.copy(foot);
  lamp.add(collar);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.088, 32, 20), body);
  ball.position.copy(joint);
  lamp.add(ball);

  // Everything above the joint is level, so it is built around its own origin: the plane of the shade's rim.
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.copy(joint).add(new THREE.Vector3(0, 0.14, 0));
  lamp.add(head);

  head.add(new THREE.Mesh(turned(outline([[0, -0.09], [0.06, -0.09], [0.06, -0.04, 0.015], [0.115, 0.0, 0.015], [0.115, 0.17, 0.015], [0, 0.17]])), body));

  const bulb = new THREE.Mesh(turned(new THREE.SplineCurve([
    [0.08, 0.16], [0.095, 0.23], [0.19, 0.36], [0.215, 0.46], [0.18, 0.58], [0.09, 0.655], [0, 0.67],
  ].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(28)), glass);
  bulb.name = 'BulbGlass';
  head.add(bulb);

  const carrier = new THREE.Group();
  carrier.name = 'ShadeCarrier';
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.016, 10, 80), body);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.36;
  carrier.add(ring);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const out = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    carrier.add(bar(out(0.1, 0.08), out(0.79, 0.36), 0.014, body));
  }
  head.add(carrier);

  // Decay is in scene units after the model is normalised, so this lights the lining, the stem and the base.
  const glow = new THREE.PointLight('#ffb765', 2, 0, 2);
  glow.position.y = 0.42;
  head.add(glow);

  // Spun shade: a coloured outside, a pale inside, a rolled rim, and a knob to lift it by.
  const shade = new THREE.Group();
  shade.name = 'Shade';
  const profile = (inset: number) => new THREE.SplineCurve([
    [1, 0], [0.955, 0.2], [0.83, 0.46], [0.6, 0.7], [0.3, 0.83], [0, 0.865],
  ].map(([r, y]) => new THREE.Vector2(Math.max(0, r - inset), Math.max(0, y - (y > 0.5 ? inset : 0))))).getPoints(36);
  shade.add(new THREE.Mesh(turned(profile(0)), colour));
  shade.add(new THREE.Mesh(turned(profile(0.024).reverse()), lining));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.989, 0.018, 10, 80), colour);
  rim.rotation.x = Math.PI / 2;
  shade.add(rim);
  const knob = new THREE.Mesh(turned(outline([[0.06, 0.84], [0.06, 0.885, 0.01], [0.034, 0.905, 0.01], [0.034, 0.93, 0.008], [0.085, 0.95, 0.02], [0.085, 0.99, 0.022], [0.045, 1.012, 0.02], [0, 1.02]])), body);
  shade.add(knob);
  head.add(shade);

  return lamp;
}
