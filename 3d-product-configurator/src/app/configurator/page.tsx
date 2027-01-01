import type { Metadata } from 'next';
import Link from 'next/link';
import { Configurator } from '@/components/configurator/Configurator';
import { productConfig } from '@/config/product.config';

export const metadata: Metadata = {
  title: `${productConfig.name} configurator`,
  description: productConfig.description,
};

export default function Page() {
  return (
    <Configurator config={productConfig}>
      <Link href="/" prefetch={false}>Back to the {productConfig.name}</Link>
    </Configurator>
  );
}
