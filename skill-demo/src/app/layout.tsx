import type { Metadata } from 'next';
import { Familjen_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { siteConfig } from '../config/site.config';
import './globals.css';

const font = Familjen_Grotesk({ subsets: ['latin'], display: 'swap' });
const { title, description, shareImage, url } = siteConfig;

export const metadata: Metadata = {
  metadataBase: new URL(url ?? 'http://localhost:3000'),
  title,
  description,
  alternates: url ? { canonical: '/' } : undefined,
  openGraph: { title, description, type: 'website', images: [{ url: shareImage.src, width: 1200, height: 630, alt: shareImage.alt }] },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.className}>
      <body>{children}</body>
    </html>
  );
}
