import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export', // ⭐️ 关键配置：启用静态导出
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // 关键修复：解决 favicon.ico 和 _not-found 在静态导出时的构建错误
  generateStaticParams: async () => {
    return [];
  },
};

export default nextConfig;
