'use client';

import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ComponentRef, type KeyboardEvent, type RefObject, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ConfigurableModel, type ConfigurableModelProps } from './ConfigurableModel';
import { ease, fitDistance } from './motion';
import type { Framing, Pose, ProductConfig, StudioLight } from './types';

type Controls = ComponentRef<typeof OrbitControls>;
const rad = THREE.MathUtils.degToRad;
const WHOLE: Framing = { center: [0.5, 0.5], size: [1, 1] };

export interface SceneCanvasProps extends ConfigurableModelProps {
  backdrop: string;
  /** The page moves the camera to this view, and the visitor cannot turn the product. */
  pose?: Pose;
  /** With a pose: where on the stage the product goes. Defaults to all of it. */
  framing?: Framing;
  /** Off inside a longer page, so the mouse wheel scrolls it. */
  zoom?: boolean;
}

export function SceneCanvas({ backdrop, onReady, pose, framing = WHOLE, zoom = true, ...model }: SceneCanvasProps) {
  const { config } = model;
  const wrapper = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls>(null);
  const [half, setHalf] = useState<THREE.Vector3 | null>(null);
  const [slow, setSlow] = useState(false);
  const onScreen = useOnScreen(wrapper);
  const ready = useCallback((size: THREE.Vector3) => { setHalf(size); onReady(size); }, [onReady]);

  // Drawn once, with every part in its starting place. The memo matters: ContactShadows starts its frame
  // count again on each re-render, so without it every click would redraw the shadow with a part in mid-air.
  const shadow = useMemo(() => config.shadow && half && (
    <ContactShadows frames={1} position={[0, -half.y - (config.idleFloat ? 0.12 : 0.01), 0]} scale={4} far={1.6} blur={2.6} opacity={0.42} resolution={256} />
  ), [config, half]);

  // Dragging needs a pointer, so the arrow keys turn the product too.
  const onKeyDown = (e: KeyboardEvent) => {
    const c = controls.current;
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [];
    if (!c || x === undefined || y === undefined) return;
    e.preventDefault();
    c.setAzimuthalAngle(c.getAzimuthalAngle() + x * 0.26);
    c.setPolarAngle(c.getPolarAngle() + y * 0.13);
  };

  return (
    <div
      ref={wrapper}
      className="pc-canvas"
      {...(pose
        ? { role: 'img', 'aria-label': `${config.name} in 3D`, style: { pointerEvents: 'none' } }
        : { role: 'application', tabIndex: 0, 'aria-label': `${config.name} in 3D. Drag or use the arrow keys to turn it.`, onKeyDown })}
    >
      <Canvas
        dpr={slow ? [1, 1.5] : [1, 2]}
        frameloop={onScreen ? 'always' : 'never'}
        camera={{ fov: config.camera.fov, near: 0.1, far: 100, position: [0, 0, 10] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <Environment files={config.lighting.hdri} environmentIntensity={config.lighting.environmentIntensity} />
          <ConfigurableModel {...model} onReady={ready}>
            {shadow}
          </ConfigurableModel>
        </Suspense>
        {config.lighting.lights.map((light, i) => <Light key={i} light={light} backdrop={backdrop} />)}
        {!pose && (
          <OrbitControls
            ref={controls}
            makeDefault
            enablePan={false}
            enableZoom={zoom}
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={0.8}
            minPolarAngle={rad(config.camera.minPolar)}
            maxPolarAngle={rad(config.camera.maxPolar)}
          />
        )}
        {half && (pose
          ? <PoseCamera half={half} camera={config.camera} pose={pose} framing={framing} still={model.reducedMotion} />
          : <FitCamera half={half} camera={config.camera} controls={controls} />)}
        {!slow && <SlowFrames onSlow={() => setSlow(true)} />}
      </Canvas>
    </div>
  );
}

/** Fits the product together with the headroom above it. The camera looks at the middle of the two, `rise` above centre. */
function frame(half: THREE.Vector3, view: ProductConfig['camera'], aspect: number) {
  const rise = (view.headroom ?? 0) / 2;
  return { rise, fit: fitDistance({ x: half.x, y: half.y + rise, z: half.z }, view.fov, aspect, rad(view.polar), view.margin) };
}

/** Glides to each new pose. Angles and distance are eased apart, so the camera swings round the product, not through it. */
function PoseCamera({ half, camera: view, pose, framing, still }: { half: THREE.Vector3; camera: ProductConfig['camera']; pose: Pose; framing: Framing; still: boolean }) {
  const now = useRef<number[] | null>(null);
  useFrame(({ camera, size }, delta) => {
    if (!size.height) return;
    const [w, h] = framing.size, [cx, cy] = framing.center;
    const { fit, rise } = frame(half, view, (size.width * w) / (size.height * h));
    const [x, y, z] = pose.look ?? [0, rise, 0];
    const goal = [rad(pose.azimuth), rad(pose.polar), fit / h / (pose.zoom ?? 1), x, y, z, 0.5 - cx, 0.5 - cy];
    const k = still || !now.current ? 1 : ease(Math.min(delta * 1000, 34), 320);
    const v = now.current = (now.current ?? goal).map((from, i) => from + (goal[i] - from) * k);
    camera.position.setFromSphericalCoords(v[2], v[1], v[0]);
    camera.position.x += v[3]; camera.position.y += v[4]; camera.position.z += v[5];
    camera.lookAt(v[3], v[4], v[5]);
    // Slides the picture, not the camera, so the product is seen from the same angle wherever it stands.
    (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, v[6] * size.width, v[7] * size.height, size.width, size.height);
  });
  return null;
}

/** Keeps the whole product in view at any stage shape, and keeps the visitor's angle and zoom on resize. */
function FitCamera({ half, camera: view, controls }: { half: THREE.Vector3; camera: ProductConfig['camera']; controls: RefObject<Controls | null> }) {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const fitted = useRef(0);

  useLayoutEffect(() => {
    const c = controls.current;
    if (!c || !Number.isFinite(aspect) || aspect <= 0) return;
    const { fit, rise } = frame(half, view, aspect);
    if (!fitted.current) camera.position.setFromSphericalCoords(fit, rad(view.polar), rad(view.azimuth));
    else camera.position.sub(c.target).multiplyScalar(fit / fitted.current);
    c.target.set(0, rise, 0);
    camera.position.add(c.target);
    fitted.current = fit;
    c.minDistance = fit * view.minDistance;
    c.maxDistance = fit * view.maxDistance;
    c.update();
  }, [half, aspect, view, camera, controls]);
  return null;
}

function Light({ light, backdrop }: { light: StudioLight; backdrop: string }) {
  const ref = useRef<THREE.DirectionalLight>(null);
  const goal = useRef(new THREE.Color());
  useFrame((_, delta) => {
    if (light.tracksBackdrop) ref.current?.color.lerp(goal.current.set(backdrop), ease(delta * 1000, 170));
  });
  return <directionalLight ref={ref} color={light.color} intensity={light.intensity} position={light.position} />;
}

/** Three slow half-seconds in a row lower the resolution once. It never goes back up, because that flickers. */
function SlowFrames({ onSlow }: { onSlow: () => void }) {
  const s = useRef({ frames: 0, ms: 0, strikes: 0 });
  useFrame((_, delta) => {
    const c = s.current, dt = delta * 1000;
    if (dt > 250) return; // loading stalls are not the steady rate
    c.ms += dt;
    if (++c.frames < 30) return;
    c.strikes = c.ms / c.frames > 24 ? c.strikes + 1 : 0;
    c.frames = c.ms = 0;
    if (c.strikes === 3) onSlow();
  });
  return null;
}

/** Stops drawing while the stage is scrolled away. */
function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}
