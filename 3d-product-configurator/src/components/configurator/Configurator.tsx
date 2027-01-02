'use client';

import { type CSSProperties, type ReactNode, useCallback, useState } from 'react';
import './configurator.css';
import { ConfiguratorUI, type Selection } from './ConfiguratorUI';
import { LazyScene, useMedia, useReducedMotion } from './LazyScene';
import { LivingBackdrop } from './LivingBackdrop';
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
  const narrow = useMedia('(max-width: 820px)');

  const onTintLanded = useCallback((tint: Tint) => setBackdrop(tint.background ?? config.background), [config]);

  const Page = section ? 'section' : 'main', Title = section ? 'h2' : 'h1';

  return (
    <Page
      id={section?.id}
      className="pc"
      data-backdrop={backdrop}
      data-backdrop-at={narrow ? '0.5,0.4' : '0.34,0.55'}
      data-backdrop-words=""
      style={{ '--pc-ink': inkOn(backdrop), '--pc-paper': backdrop, '--pc-accent': config.accent } as CSSProperties}
    >
      {/* Inside a longer page, the page draws the backdrop. */}
      {!section && <LivingBackdrop color={backdrop} words={config.name} reducedMotion={reducedMotion} />}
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
