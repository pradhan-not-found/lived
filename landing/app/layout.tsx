import type { Metadata, Viewport } from 'next';
import { Instrument_Sans } from 'next/font/google';
import './globals.css';

const sans = Instrument_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Lived — Every dot is a day you lived',
  description: 'See your day, month, year and life as dots. Lock Screen and Home Screen widgets, live to the minute.',
  metadataBase: new URL(process.env.SITE_URL ?? 'https://pradhan-not-found.github.io/lived/'),
  openGraph: { title: 'Lived — Every dot is a day you lived', description: 'See your day, month, year and life as dots.' },
};

export const viewport: Viewport = { themeColor: '#f2f2f2', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
