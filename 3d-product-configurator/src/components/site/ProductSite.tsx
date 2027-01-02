import type { CSSProperties, ReactNode } from 'react';
import { Configurator } from '../configurator/Configurator';
import type { ProductConfig } from '../configurator/types';
import './site.css';
import { SiteBackdrop, Story } from './Story';
import type { SiteConfig } from './types';

/** The whole product page. All of its text is in the HTML, so it can be read and indexed before the 3D loads. */
export function ProductSite({ site, product, configuratorNote }: { site: SiteConfig; product: ProductConfig; configuratorNote?: ReactNode }) {
  const { details, questions, background } = site;
  return (
    <div className="ps" style={{ '--ps-accent': product.accent } as CSSProperties}>
      <SiteBackdrop site={site} product={product} />
      <header className="ps-header">
        <a className="ps-name" href="#top">{site.brand ?? product.name}</a>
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
          <section id="details" className="ps-section" data-backdrop={background} data-backdrop-words="">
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
          <section id="questions" className="ps-section" data-backdrop={background} data-backdrop-words="">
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
