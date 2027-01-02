'use client';

import { useEffect, useRef, useState } from 'react';
import { LazyScene, useMedia, useReducedMotion } from '../configurator/LazyScene';
import { LivingBackdrop } from '../configurator/LivingBackdrop';
import type { Framing, ProductConfig } from '../configurator/types';
import type { Look, SiteConfig } from './types';

// Where the product stands. The opening keeps its corners free for the slogan; later scenes make room for the text.
const WIDE: [Framing, Framing] = [{ center: [0.5, 0.53], size: [0.5, 1] }, { center: [0.72, 0.5], size: [0.54, 1] }];
const TALL: [Framing, Framing] = [{ center: [0.5, 0.45], size: [0.94, 0.46] }, { center: [0.5, 0.33], size: [1, 0.52] }];

function tintOf({ tints }: ProductConfig, look: Look) {
  return tints && (tints.options.find((o) => o.id === (look.tint ?? tints.defaultId)) ?? tints.options[0]);
}

/** The top of the page. The product stays in view and changes as each scene scrolls past. */
export function Story({ site, product }: { site: SiteConfig; product: ProductConfig }) {
  const { opening, scenes, action } = site;
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const reducedMotion = useReducedMotion();
  const tall = useMedia('(max-width: 820px) and (orientation: portrait)');

  useEffect(() => {
    const articles = [...list.current!.children];
    // A scene takes over when it crosses a line on the screen. On tall screens the line is near the bottom,
    // so the old text has faded before it reaches the product.
    const observer = new IntersectionObserver((entries) => {
      const entered = entries.findLast((e) => e.isIntersecting);
      if (entered) setActive(articles.indexOf(entered.target));
    }, { rootMargin: tall ? '-88% 0px -12% 0px' : '-60% 0px -40% 0px' });
    articles.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tall]);

  const { finishes, parts } = product;
  const look: Look = active ? scenes[active - 1] : opening;
  const finish = finishes.options.find((o) => o.id === (look.finish ?? finishes.defaultId)) ?? finishes.options[0];
  const tint = tintOf(product, look);
  const backdrop = tint?.background ?? product.background;
  const framing = (tall ? TALL : WIDE)[active ? 1 : 0];

  return (
    <div className="ps-story" data-backdrop={backdrop} data-backdrop-at={framing.center.join()} data-backdrop-words={active ? '' : undefined}>
      <div className="ps-stage">
        <LazyScene
          config={product}
          finish={finish}
          tint={tint}
          opacity={tint?.opacity ?? 1}
          attached={Object.fromEntries(parts.map((p) => [p.id, !look.detached?.includes(p.id)]))}
          reducedMotion={reducedMotion}
          backdrop={backdrop}
          pose={look.pose}
          framing={framing}
        />
      </div>
      <div ref={list} className="ps-scenes">
        <article className="ps-opening" data-active={active === 0 || undefined}>
          <h1><span>{opening.slogan[0]}</span> <span>{opening.slogan[1]}</span></h1>
          <div>
            <p>{opening.text}</p>
            <a className="ps-action" href="#configure">{action}</a>
          </div>
        </article>
        {scenes.map(({ title, text }, i) => (
          <article key={title} data-active={active === i + 1 || undefined}>
            <h2>{title}</h2>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

/** One backdrop for the whole page. Each section says which colour it wants. */
export function SiteBackdrop({ site, product }: { site: SiteConfig; product: ProductConfig }) {
  const color = tintOf(product, site.opening)?.background ?? product.background;
  return <LivingBackdrop color={color} words={product.name} reducedMotion={useReducedMotion()} />;
}
