import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output:"export",
  basePath:'/percy-build-diff-summary',
  images:{
    unoptimized: true
  }
};

export default nextConfig;
