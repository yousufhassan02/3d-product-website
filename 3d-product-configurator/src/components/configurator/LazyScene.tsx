'use client';

import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { SceneCanvasProps } from './SceneCanvas';

// three.js is most of the download. It loads after the page has text, and only when a scene is about to be seen.
const SceneCanvas = lazy(() => import('./SceneCanvas').then((m) => ({ default: m.SceneCanvas })));

/** The 3D scene with a loading message, and an error message in its place when it cannot start. */
export function LazyScene(props: Omit<SceneCanvasProps, 'onReady'>) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setNear(true);
      observer.disconnect();
    }, { rootMargin: '600px' });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="pc-scene">
      <SceneBoundary>
        {near && <Suspense fallback={null}><SceneCanvas {...props} onReady={onReady} /></Suspense>}
        {!ready && <p className="pc-status" role="status">Loading the 3D model</p>}
      </SceneBoundary>
    </div>
  );
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');
export function useMedia(media: string) {
  const subscribe = useCallback((changed: () => void) => {
    const query = matchMedia(media);
  query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
  }, [media]);
  return useSyncExternalStore(subscribe, () => matchMedia(media).matches, () => false);
}

/** A missing model or no WebGL shows a message instead of a blank page. The rest of the page keeps working. */
class SceneBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error('[configurator] The 3D view could not start. Is the model path in the config right?', error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <p className="pc-status" role="alert">
        The 3D view could not start. Turn on WebGL in this browser, or try another one.
      </p>
    );
  }
}
