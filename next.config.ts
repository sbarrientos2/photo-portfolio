import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
  },
  async redirects() {
    return [
      // Old URLs from the first version of the site
      { source: '/portfolio/:id', destination: '/destinations/:id', permanent: true },
    ];
  },
};

export default nextConfig;
