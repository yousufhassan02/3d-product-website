import type { CSSProperties, ReactNode } from 'react';
import { Configurator } from '../configurator/Configurator';
import { inkOn } from '../configurator/motion';
import type { ProductConfig } from '../configurator/types';
import './site.css';
import { Story } from './Story';
import type { SiteConfig } from './types';

/** The whole product page. All of its text is in the HTML, so it can be read and indexed before the 3D loads. */
export function ProductSite({ site, product, configuratorNote }: { site: SiteConfig; product: ProductConfig; configuratorNote?: ReactNode }) {
  const { details, questions, theme } = site;
  const firstTint = product.tints?.options.find((o) => o.id === (site.scenes[0].tint ?? product.tints?.defaultId));
  return (
    <div className="ps" style={{ '--ps-paper': theme.paper, '--ps-ink': theme.ink } as CSSProperties}>
      <header className="ps-header" style={{ color: inkOn(firstTint?.background ?? product.background) }}>
        <a className="ps-name" href="#top">{product.name}</a>
        <nav aria-label="Page">
          {details && <a href="#details">{details.title}</a>}
          {questions && <a href="#questions">{questions.title}</a>}
          <a href="#configure">{site.action}</a>
        </nav>
      </header>

      <main id="top">
        <Story site={site} product={product} />

        <Configurator config={product} section={{ id: 'configure', ...site.configurator }}>{configuratorNote}</Configurator>

        {details && (
          <section id="details" className="ps-section">
            <div>
              <h2>{details.title}</h2>
              {details.text && <p>{details.text}</p>}
            </div>
            <dl>
              {details.rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </section>
        )}

        {questions && (
          <section id="questions" className="ps-section">
            <h2>{questions.title}</h2>
            <div>
              {questions.items.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="ps-footer"><p>{site.footer}</p></footer>
    </div>
  );
}
