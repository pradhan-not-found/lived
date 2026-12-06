import type { Metadata, Viewport } from 'next';
import { Instrument_Sans } from 'next/font/google';
import { SITE_URL } from '@/components/seo';
import './globals.css';

const sans = Instrument_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-sans', display: 'swap' });

const TITLE = 'Lived — Every dot is a day you lived';
const DESCRIPTION =
  'Lived is a free, minimalist Android app that shows your day, month, year and life as dots, with a Home Screen widget. No account, no ads, no tracking.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: '%s — Lived' },
  description: DESCRIPTION,
  applicationName: 'Lived',
  keywords: [
    'Lived',
    'life in dots',
    'year progress',
    'life calendar',
    'days left in the year',
    'memento mori app',
    'year progress widget',
    'Home Screen widget',
    'Android widget',
    'minimal app',
    'minimal apps',
    'minimalist app',
    'minimal Android app',
    'minimalist widget',
    'black and white app',
  ],
  category: 'lifestyle',
  alternates: { canonical: '/' },
  formatDetection: { telephone: false, email: false, address: false },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Lived',
    title: TITLE,
    description: DESCRIPTION,
    locale: 'en_GB',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: '#f2f2f2', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
