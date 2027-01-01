import Link from 'next/link';
import { ProductSite } from '@/components/site/ProductSite';
import { productConfig } from '@/config/product.config';
import { siteConfig } from '@/config/site.config';

// Tells search engines what the page is about. Add offers or ratings only if they are real.
const productData = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: productConfig.name,
  description: siteConfig.description,
  image: siteConfig.url && new URL(siteConfig.shareImage.src, siteConfig.url).href,
}).replace(/</g, '\\u003c');

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productData }} />
      <ProductSite
        site={siteConfig}
        product={productConfig}
        configuratorNote={<Link href="/configurator">Open the configurator full screen</Link>}
      />
    </>
  );
}
