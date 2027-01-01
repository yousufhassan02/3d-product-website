import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site.config';

export default function sitemap(): MetadataRoute.Sitemap {
  return siteConfig.url ? ['/', '/configurator'].map((path) => ({ url: new URL(path, siteConfig.url).href })) : [];
}
