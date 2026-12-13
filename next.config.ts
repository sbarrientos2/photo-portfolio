import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    // 75 = default (q_auto:good), 100 = BEST (q_auto:best); see image-loader.ts
    qualities: [75, 100],
    // Extra steps between 2048 and 3840 so retina laptops don't jump straight to 4K files
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3200, 3840],
  },
  async redirects() {
    return [
      // Old URLs from the first version of the site
      { source: '/portfolio/:id', destination: '/destinations/:id', permanent: true },
    ];
  },
};

export default nextConfig;
