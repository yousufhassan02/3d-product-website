'use client';

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import './configurator.css';
import { ConfiguratorUI, type Selection } from './ConfiguratorUI';
import { LazyScene, useReducedMotion } from './LazyScene';
import { inkOn } from './motion';
import type { ProductConfig, Tint } from './types';

const byId = <T extends { id: string }>(options: T[], id?: string) => options.find((o) => o.id === id) ?? options[0];

export interface ConfiguratorProps {
  config: ProductConfig;
  /** Set this to place the configurator in a longer page. It becomes a section with this id, heading and text. */
  section?: { id: string; title: string; description: string };
  /** Shown at the bottom. */
  children?: ReactNode;
}

export function Configurator({ config, section, children }: ConfiguratorProps) {
  const firstTint = config.tints && byId(config.tints.options, config.tints.defaultId);
  const [selection, setSelection] = useState<Selection>(() => ({
    finishId: byId(config.finishes.options, config.finishes.defaultId).id,
    tintId: firstTint?.id,
    opacity: firstTint?.opacity ?? 1,
    attached: Object.fromEntries(config.parts.map((p) => [p.id, p.attachedByDefault !== false])),
  }));
  const [backdrop, setBackdrop] = useState(firstTint?.background ?? config.background);
  const reducedMotion = useReducedMotion();

  const onTintLanded = useCallback((tint: Tint) => setBackdrop(tint.background ?? config.background), [config]);

  const Page = section ? 'section' : 'main', Title = section ? 'h2' : 'h1';

  return (
    <Page id={section?.id} className="pc" style={{ '--pc-ink': inkOn(backdrop), '--pc-paper': backdrop } as CSSProperties}>
      <Backdrop color={backdrop} reducedMotion={reducedMotion} />
      <header className="pc-title">
        <Title>{section?.title ?? config.name}</Title>
        <p>{section?.description ?? config.description}</p>
      </header>
      <div className="pc-stage">
        <LazyScene
          config={config}
          finish={byId(config.finishes.options, selection.finishId)}
          tint={config.tints && byId(config.tints.options, selection.tintId)}
          opacity={selection.opacity}
          attached={selection.attached}
          reducedMotion={reducedMotion}
          backdrop={backdrop}
          zoom={!section}
          onTintLanded={onTintLanded}
        />
      </div>
      <ConfiguratorUI config={config} selection={selection} onChange={(change) => setSelection((s) => ({ ...s, ...change }))} />
      {children && <footer className="pc-footer">{children}</footer>}
    </Page>
  );
}

/** The colour runs out from the product across the page. A disc growing by transform alone stays on the compositor. */
function Backdrop({ color, reducedMotion }: { color: string; reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const painted = useRef(color);
  const [initial] = useState(color);

  useEffect(() => {
    const el = ref.current;
    if (!el || painted.current === color) return;
    painted.current = color;
    const stage = el.parentElement!.querySelector('.pc-stage')!.getBoundingClientRect();
    const page = el.getBoundingClientRect();
    const x = stage.left + stage.width / 2 - page.left, y = stage.top + stage.height / 2 - page.top;
    const r = Math.hypot(Math.max(x, page.width - x), Math.max(y, page.height - y));
    const layer = document.createElement('i');
    layer.style.background = color;
    if (!reducedMotion) Object.assign(layer.style, { inset: 'auto', left: `${x - r}px`, top: `${y - r}px`, width: `${2 * r}px`, height: `${2 * r}px`, borderRadius: '50%' });
    el.append(layer);
    const run = layer.animate(
      reducedMotion ? { opacity: [0, 1] } : { transform: ['scale(0)', 'scale(1)'] },
      { duration: reducedMotion ? 200 : 750, easing: reducedMotion ? 'ease' : 'cubic-bezier(.23,1,.32,1)' },
    );
    run.onfinish = () => {
      layer.style.cssText = `background:${color}`; // a plain fill again, so it follows a resize
      while (layer.previousElementSibling) layer.previousElementSibling.remove();
    };
  }, [color, reducedMotion]);

  return <div ref={ref} className="pc-backdrop" aria-hidden="true" style={{ background: initial }} />;
}
