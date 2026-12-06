import type { NextConfig } from 'next';
import path from 'node:path';

// GitHub Pages serves the site from /<repo>; the deploy workflow sets BASE_PATH.
const basePath = process.env.BASE_PATH || undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  // The Expo app's lockfile sits one level up; this package is its own root.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
