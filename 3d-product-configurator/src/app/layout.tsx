import type { Metadata, Viewport } from 'next';
import { Familjen_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { siteConfig as site } from '@/config/site.config';
import './globals.css';

const font = Familjen_Grotesk({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  ...(site.url && { metadataBase: new URL(site.url), alternates: { canonical: './' } }),
  title: site.title,
  description: site.description,
  openGraph: { type: 'website', images: [{ url: site.shareImage.src, alt: site.shareImage.alt, width: 1200, height: 630 }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>{children}</body>
    </html>
  );
}
