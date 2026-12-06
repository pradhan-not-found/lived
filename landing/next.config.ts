import type { NextConfig } from 'next';
import path from 'node:path';

// Optional sub-path hosting (unused on Vercel).
const basePath = process.env.BASE_PATH || undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // No Next.js badge in the corner while developing.
  devIndicators: false,
  // The Expo app's lockfile sits one level up; this package is its own root.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
