import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Menghasilkan bundle mandiri (.next/standalone) yang dipakai Dockerfile
  // agar image produksi tetap ramping.
  output: "standalone",
  experimental: {
    serverActions: { // Berkas dikirim lewat Server Action, jadi batasnya harus di atas
    // batas ukuran berkas (100 MB) plus ruang untuk field lainnya.
    bodySizeLimit: "110mb" },
  },
};

export default nextConfig;
