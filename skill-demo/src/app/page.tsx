import { siteConfig } from '../config/site.config';
import { LampSite } from './LampSite';

const productData = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: 'Perch',
  description: siteConfig.description,
  image: new URL(siteConfig.shareImage.src, siteConfig.url ?? 'http://localhost:3000').href,
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productData).replace(/</g, '\\u003c') }} />
      <LampSite />
    </>
  );
}
