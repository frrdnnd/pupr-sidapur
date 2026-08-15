import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Menghasilkan bundle mandiri (.next/standalone) yang dipakai Dockerfile
  // agar image produksi tetap ramping.
  output: "standalone",
};

export default nextConfig;
