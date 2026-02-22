import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phaser はブラウザ専用モジュールなので SSR バンドルから除外
  serverExternalPackages: ['phaser'],
};

export default nextConfig;
