'use client';

import { ProductSite } from '../components/site/ProductSite';
import { productConfig } from '../config/product.config';
import { siteConfig } from '../config/site.config';

// A client file because the product config holds a function (the model builder),
// which a server component cannot pass on. The text is still rendered on the server.
export function LampSite() {
  return <ProductSite site={siteConfig} product={productConfig} />;
}
