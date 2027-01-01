'use client';

import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createTravel, ease, recoil, stepTravel } from './motion';
import type { Finish, ProductConfig, Tint } from './types';

const COLOR_MS = 170; // time constant for colour and material blends
const SWAP_LIFT = 0.8; // how far a part lifts when its tint changes
const SWAP_PACE = 0.5; // a tint swap runs at twice the speed of the lift button

export interface ConfigurableModelProps {
  config: ProductConfig;
  finish: Finish;
  tint?: Tint;
  opacity: number;
  /** Part id to whether it is on the product. */
  attached: Record<string, boolean>;
  reducedMotion: boolean;
  /** Half sizes of the normalised model, for fitting the camera. */
  onReady: (half: THREE.Vector3) => void;
  /** The new tint is on the product. Recolour the backdrop here, so it changes on the hit. */
  onTintLanded?: (tint: Tint) => void;
  /** Turns with the entrance but does not hover, such as a shadow. */
  children?: ReactNode;
}

export function ConfigurableModel(props: ConfigurableModelProps) {
  const { model } = props.config;
  return 'url' in model ? <GltfModel {...props} url={model.url} /> : <BuiltModel {...props} build={model.build} />;
}

function GltfModel({ url, ...props }: ConfigurableModelProps & { url: string }) {
  return <Rig {...props} source={useGLTF(url).scene} />;
}

function BuiltModel({ build, ...props }: ConfigurableModelProps & { build: () => THREE.Object3D }) {
  return <Rig {...props} source={useMemo(build, [build])} />;
}

/** Clones the model, normalises its size and looks up everything the config names. */
function prepare(source: THREE.Object3D, config: ProductConfig) {
  // useGLTF caches the scene, so recolouring it directly would leak into every other use of the file.
  const root = SkeletonUtils.clone(source);
  const clones = new Map<THREE.Material, THREE.Material>();
  const copy = (m: THREE.Material) => {
    if (!clones.has(m)) clones.set(m, m.clone());
    return clones.get(m)!;
  };
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
  });

  const holder = new THREE.Group();
  holder.add(root);
  holder.rotation.set(...(config.model.rotation ?? [0, 0, 0]).map(THREE.MathUtils.degToRad) as [number, number, number]);
  const box = new THREE.Box3().setFromObject(holder, true);
  if (box.isEmpty()) throw new Error('The model has no visible geometry.');
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const scale = 1 / half.length();
  holder.scale.setScalar(scale);
  holder.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
  holder.updateMatrixWorld(true);

  // GLTFLoader turns spaces into underscores and drops []./: from names, so compare them the same way.
  const clean = THREE.PropertyBinding.sanitizeNodeName;
  const names = new Set<string>();
  root.traverse((o) => { if (o.name) names.add(o.name); });
  clones.forEach((m) => { if (m.name) names.add(m.name); });
  const missing = (name: string) =>
    console.warn(`[configurator] "${name}" is not in the model. Names in it: ${[...names].sort().join(', ')}`);

  const findNode = (name: string) => {
    let found: THREE.Object3D | undefined;
    root.traverse((o) => { if (!found && clean(o.name) === clean(name)) found = o; });
    if (!found) missing(name);
    return found;
  };
  const findMaterials = (targets: string[]) => {
    const found = new Set<THREE.MeshStandardMaterial>();
    for (const target of targets) {
      const before = found.size;
      const add = (m: THREE.Material) => { if (m instanceof THREE.MeshStandardMaterial) found.add(m); };
      clones.forEach((m) => { if (m.name === target) add(m); });
      if (found.size > before) continue;
      findNode(target)?.traverse((o) => { if (o instanceof THREE.Mesh) [o.material].flat().forEach(add); });
    }
    return [...found].map((material) => ({ material, roughness: material.roughness, metalness: material.metalness }));
  };

  const finishes = findMaterials(config.finishes.targets);
  const tints = findMaterials(config.tints?.targets ?? []);
  // See-through tints must not hide what is behind them, and they draw last. Solid colours stay ordinary opaque surfaces.
  const seeThrough = config.tints?.options.some((t) => t.opacity < 1) ?? false;
  if (seeThrough) tints.forEach(({ material }) => { material.transparent = true; material.depthWrite = false; });
  root.traverse((o) => {
    if (seeThrough && o instanceof THREE.Mesh && tints.some((t) => [o.material].flat().includes(t.material))) o.renderOrder = 1;
  });

  const parts = config.parts.map((part) => ({
    part,
    travel: createTravel(part.attachedByDefault === false ? 1 : 0),
    arrived: true,
    reveal: (part.reveal ?? []).flatMap((name) => findNode(name) ?? []),
    nodes: part.nodes.flatMap(({ name, offset, rotation = [0, 0, 0] }) => {
      const node = findNode(name);
      if (!node?.parent) return [];
      // Config offsets use the product's axes. Convert them to the axes of the node's own parent,
      // so nested, rotated and scaled hierarchies move the same way.
      const toParent = node.parent.matrixWorld.clone().invert();
      const parentTurn = node.parent.getWorldQuaternion(new THREE.Quaternion());
      const turn = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(...rotation.map(THREE.MathUtils.degToRad) as [number, number, number]),
      );
      return [{
        node,
        home: node.position.clone(),
        offset: new THREE.Vector3(...offset).applyMatrix3(new THREE.Matrix3().setFromMatrix4(toParent)),
        homeTurn: node.quaternion.clone(),
        offTurn: parentTurn.clone().invert().multiply(turn).multiply(parentTurn).multiply(node.quaternion),
      }];
    }),
  }));

  return { holder, half: half.multiplyScalar(scale), finishes, tints, parts, materials: [...clones.values()] };
}

function Rig({
  source, config, finish, tint, opacity, attached, reducedMotion, onReady, onTintLanded, children,
}: ConfigurableModelProps & { source: THREE.Object3D }) {
  const rig = useMemo(() => prepare(source, config), [source, config]);
  const entrance = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  // Per-frame values live in a ref. Putting them in React state would re-render 60 times a second.
  const live = useRef({
    first: true, // the first frame shows the starting options at once
    shown: tint, // the tint on the product now, which trails `tint` until a swap turns round
    swap: null as 'lift' | 'land' | null,
    hit: 1e4, // ms since a part last landed
    intro: 1,
    color: new THREE.Color(),
  });

  useEffect(() => { onReady(rig.half); }, [rig, onReady]);
  useEffect(() => () => rig.materials.forEach((m) => m.dispose()), [rig]);

  useFrame(({ clock }, delta) => {
    const s = live.current;
    const dt = Math.min(delta * 1000, 34); // after a stall or a hidden tab, carry on instead of jumping
    const k = reducedMotion || s.first ? 1 : ease(dt, COLOR_MS);

    s.color.set(finish.color);
    for (const { material, roughness, metalness } of rig.finishes) {
      material.color.lerp(s.color, k);
      material.roughness += ((finish.roughness ?? roughness) - material.roughness) * k;
      material.metalness += ((finish.metalness ?? metalness) - material.metalness) * k;
    }

    // A new tint: lift the part, change colour at the top, snap it back. If the part is off, just blend.
    const swapPart = config.tints?.swapPart;
    if (tint && tint.id !== s.shown?.id && s.swap !== 'lift') {
      if (swapPart && attached[swapPart] && !reducedMotion) s.swap = 'lift';
      else { s.shown = tint; s.swap = null; onTintLanded?.(tint); }
    }

    s.hit += dt;
    for (const p of rig.parts) {
      const { part, travel } = p;
      const swapping = part.id === swapPart && s.swap !== null;
      if (swapping && !attached[part.id]) { // lifted off by hand mid-swap
        s.swap = null;
        if (tint) { s.shown = tint; onTintLanded?.(tint); }
      }
      const target = !attached[part.id] ? 1 : part.id === swapPart && s.swap === 'lift' ? SWAP_LIFT : 0;
      const wasArrived = p.arrived && travel.target === target;
      if (reducedMotion) {
        Object.assign(travel, createTravel(target));
        p.arrived = true;
      } else {
        p.arrived = stepTravel(travel, target, part.transition, dt, part.id === swapPart && s.swap ? SWAP_PACE : 1);
        if (p.arrived && !wasArrived) {
          if (target === 0) s.hit = 0;
          if (part.id === swapPart && tint) {
            if (s.swap === 'lift') {
              s.shown = tint;
              s.swap = 'land';
              rig.tints.forEach(({ material }) => { material.color.set(tint.color); material.opacity = opacity; });
            } else if (s.swap === 'land') {
              s.swap = null;
              onTintLanded?.(tint);
            }
          }
        }
      }
      for (const n of p.nodes) {
        n.node.position.copy(n.home).addScaledVector(n.offset, travel.x);
        n.node.quaternion.slerpQuaternions(n.homeTurn, n.offTurn, travel.x);
      }
      for (const node of p.reveal) node.visible = travel.x > 0.02;
    }

    if (s.shown && s.shown.id === tint?.id) {
      s.color.set(s.shown.color);
      for (const { material } of rig.tints) {
        material.color.lerp(s.color, k);
        material.opacity += (opacity - material.opacity) * k;
      }
    }

    s.first = false;
    if (!entrance.current || !float.current || reducedMotion) return;
    entrance.current.rotation.y = -0.7 * s.intro;
    s.intro *= 1 - ease(dt, 420);
    const t = clock.elapsedTime, idle = config.idleFloat ? 1 : 0;
    float.current.rotation.set(
      Math.sin(t / 1.1) * 0.025 * idle - recoil(s.hit),
      Math.sin(t / 1.9) * 0.07 * idle,
      Math.sin(t / 2.6) * 0.025 * idle,
    );
    float.current.position.y = Math.sin(t / 1.1) * 0.012 * idle;
    // A product that stands on a surface nods about its foot, so the base does not slide.
    if (!idle) float.current.position.z = Math.sin(float.current.rotation.x) * rig.half.y;
  });

  return (
    <group ref={entrance}>
      <group ref={float}>
        <primitive object={rig.holder} />
      </group>
      {children}
    </group>
  );
}
