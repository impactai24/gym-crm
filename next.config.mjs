/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next's own dev badge sits on top of the Home tab at phone width.
  devIndicators: false,
  experimental: {
    // Member photos are shrunk in the browser first (about 100 KB), this is only a safety margin.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

export default nextConfig;
