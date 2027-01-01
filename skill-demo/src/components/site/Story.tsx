'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { LazyScene, useReducedMotion } from '../configurator/LazyScene';
import { inkOn } from '../configurator/motion';
import type { ProductConfig } from '../configurator/types';
import type { SiteConfig } from './types';

/** The top of the page. The product stays in view and changes as each scene scrolls past. */
export function Story({ site, product }: { site: SiteConfig; product: ProductConfig }) {
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const articles = [...list.current!.children];
    // A scene takes over when it crosses a line 60% of the way down the screen.
    const observer = new IntersectionObserver((entries) => {
      const entered = entries.findLast((e) => e.isIntersecting);
      if (entered) setActive(articles.indexOf(entered.target));
    }, { rootMargin: '-60% 0px -40% 0px' });
    articles.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const { finishes, tints, parts } = product;
  const scene = site.scenes[active];
  const finish = finishes.options.find((o) => o.id === (scene.finish ?? finishes.defaultId)) ?? finishes.options[0];
  const tint = tints && (tints.options.find((o) => o.id === (scene.tint ?? tints.defaultId)) ?? tints.options[0]);
  const backdrop = tint?.background ?? product.background;

  return (
    <div className="ps-story" style={{ '--ps-paper': backdrop, '--ps-ink': inkOn(backdrop) } as CSSProperties}>
      <div className="ps-stage">
        <LazyScene
          config={product}
          finish={finish}
          tint={tint}
          opacity={tint?.opacity ?? 1}
          attached={Object.fromEntries(parts.map((p) => [p.id, !scene.detached?.includes(p.id)]))}
          reducedMotion={reducedMotion}
          backdrop={backdrop}
          pose={scene.pose}
        />
      </div>
      <div ref={list} className="ps-scenes">
        {site.scenes.map(({ title, text }, i) => (
          <article key={title}>
            {i === 0 ? <h1>{title}</h1> : <h2>{title}</h2>}
            <p>{text}</p>
            {i === 0 && <a className="ps-action" href="#configure">{site.action}</a>}
          </article>
        ))}
      </div>
    </div>
  );
}
