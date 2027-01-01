import * as THREE from 'three';

// The lamp, modelled in code. Units are arbitrary: the configurator normalises the size.
// The config finds things by name: materials "Body" and "Shade", and the node "ShadePart".

const GLOBE_Y = 2.95;
const RING = { r: 0.845, y: 3.09 };
const STEM_X = -0.62;

const v2 = (points: [number, number][]) => points.map(([x, y]) => new THREE.Vector2(x, y));

/** A turned profile, listed bottom to top for an outside surface and top to bottom for an inside one. */
const turned = (points: THREE.Vector2[], segments = 128) => new THREE.LatheGeometry(points, segments);

/** Rounds the corners of a profile, so every edge has a face that catches light. */
function rounded(points: [number, number][], radius: number) {
  const p = v2(points);
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]);
    const r = Math.min(radius, a.length() / 2, b.length() / 2);
    const from = p[i].clone().add(a.setLength(r)), to = p[i].clone().add(b.setLength(r));
    out.push(...new THREE.QuadraticBezierCurve(from, p[i], to).getPoints(8));
  }
  return [...out, p[p.length - 1]];
}

/** Outside of the shade, rim to crown: a straight cone with a soft shoulder. */
const shadeProfile = (inset: number) =>
  rounded([[1.36 - inset, 2.42], [0.64 - inset, 3.5 - inset], [0, 3.56 - inset]], 0.34);

/** A small wheel with a ribbed edge. */
function ribbedKnob(radius: number, height: number) {
  const ribs = 28, shape = new THREE.Shape();
  for (let i = 0; i <= ribs * 4; i++) {
    const a = (i / (ribs * 4)) * Math.PI * 2;
    const r = radius + Math.cos(a * ribs) * radius * 0.035;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(r, 0);
  }
  const bevel = 0.018;
  return new THREE.ExtrudeGeometry(shape, { depth: height - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 })
    .rotateX(-Math.PI / 2)
    .translate(0, bevel, 0);
}

/** The cable leaves the back of the base and fades out, so it does not end in a cut. */
function cable() {
  const path = new THREE.CatmullRomCurve3([
    [-0.3, 0.1, -0.8], [-0.3, 0.09, -0.98], [-0.28, 0.04, -1.12], [-0.22, 0.035, -1.33],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geometry = new THREE.TubeGeometry(path, 96, 0.032, 12);
  const uv = geometry.attributes.uv, rgba = new Float32Array(uv.count * 4).fill(1);
  for (let i = 0; i < uv.count; i++) rgba[i * 4 + 3] = 1 - THREE.MathUtils.smoothstep(uv.getX(i), 0.45, 1);
  geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'Cable', color: '#24262a', roughness: 0.85, vertexColors: true, transparent: true }));
}

/** A soft glow around the globe. It is hidden by the shade until the shade comes off. */
function halo() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0.3, 'rgba(255, 226, 170, 0.75)');
  fade.addColorStop(0.55, 'rgba(255, 220, 160, 0.26)');
  fade.addColorStop(1, 'rgba(255, 215, 150, 0)');
  c.fillStyle = fade;
  c.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  sprite.name = 'Halo';
  sprite.scale.setScalar(1.7);
  sprite.position.y = GLOBE_Y;
  return sprite;
}

export function buildLamp() {
  const lamp = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ name: 'Body', roughness: 0.3, metalness: 1 });
  const shade = new THREE.MeshStandardMaterial({ name: 'Shade', roughness: 0.42, metalness: 0 });
  const lining = new THREE.MeshStandardMaterial({ name: 'Lining', color: '#fff8ec', roughness: 0.8, emissive: '#ffc887', emissiveIntensity: 0.25 });
  const glass = new THREE.MeshStandardMaterial({ name: 'Globe', color: '#fff6e6', roughness: 0.35, emissive: '#ffc67a', emissiveIntensity: 1.9 });
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = lamp) => {
    const m = new THREE.Mesh(geometry, material);
    parent.add(m);
    return m;
  };

  // Base: a heavy disc with a shadow gap under it.
  mesh(turned(rounded([[0, 0], [0.86, 0], [0.86, 0.04], [0.98, 0.04], [0.98, 0.24], [0, 0.27]], 0.06)), body);
  mesh(turned(rounded([[0.15, 0.24], [0.15, 0.33], [0.07, 0.345]], 0.03), 48), body).position.x = STEM_X;
  const knob = mesh(ribbedKnob(0.155, 0.13), body);
  knob.name = 'Knob';
  knob.position.set(0.5, 0.25, 0.42);

  // Stem: up from one side of the base, then over to the middle.
  const stem = new THREE.CurvePath<THREE.Vector3>();
  const p = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  stem.add(new THREE.LineCurve3(p(STEM_X, 0.26), p(STEM_X, 2.08)));
  stem.add(new THREE.QuadraticBezierCurve3(p(STEM_X, 2.08), p(STEM_X, 2.4), p(STEM_X + 0.32, 2.4)));
  stem.add(new THREE.LineCurve3(p(STEM_X + 0.32, 2.4), p(0, 2.4)));
  mesh(new THREE.TubeGeometry(stem as unknown as THREE.Curve<THREE.Vector3>, 160, 0.062, 24), body);

  // Lamp holder, then three arms and the ring that carries the shade.
  mesh(turned(rounded([[0, 2.29], [0.13, 2.29], [0.2, 2.42], [0.2, 2.62], [0.15, 2.64], [0, 2.64]], 0.03), 64), body);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const at = (r: number, y: number) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(at(0.17, 2.53), at(0.72, 2.6), at(RING.r, RING.y)), 32, 0.022, 12), body);
  }
  const ring = mesh(new THREE.TorusGeometry(RING.r, 0.026, 16, 128), body);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = RING.y;

  // The light itself.
  mesh(new THREE.SphereGeometry(0.36, 64, 48), glass).position.y = GLOBE_Y;
  const light = new THREE.PointLight('#ffc98a', 2.4, 0, 2);
  light.position.y = GLOBE_Y - 0.1;
  lamp.add(light, halo());

  // Shade: outside, pale lining, rolled rim, and a knob in the base finish to lift it by.
  const part = new THREE.Group();
  part.name = 'ShadePart';
  mesh(turned(shadeProfile(0), 160), shade, part);
  mesh(turned(shadeProfile(0.035).reverse(), 160), lining, part);
  const rim = mesh(new THREE.TorusGeometry(1.343, 0.026, 16, 160), shade, part);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 2.42;
  mesh(turned(rounded([[0.06, 3.52], [0.06, 3.62], [0.13, 3.65], [0.13, 3.74], [0, 3.755]], 0.03), 64), body, part);
  lamp.add(part);

  lamp.add(cable());
  return lamp;
}
