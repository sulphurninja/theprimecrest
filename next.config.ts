import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gzip is pointless on localhost, and Next's compression wrapper keeps every 'drain' listener
  // a large page adds, which trips Node's MaxListenersExceededWarning in dev. Production keeps it.
  compress: process.env.NODE_ENV !== "development",
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "theprimecrestdemo.vercel.app" }],
        destination: "https://www.theprimecrest.com/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "plus.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "folio-one-lemon.vercel.app" },
    ],
  },
};

export default nextConfig;
