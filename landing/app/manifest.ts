import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lived',
    short_name: 'Lived',
    description: 'Every dot is a day you lived.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f2f2f2',
    theme_color: '#f2f2f2',
    icons: [
      { src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { src: '/apple-icon.png', type: 'image/png', sizes: '180x180' },
    ],
  };
}
