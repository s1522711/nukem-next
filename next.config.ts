import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // React <ViewTransition> integration: animates route changes (see PageTransition).
    viewTransition: true,
    serverActions: {
      // Default is 1 MB, too small for product image uploads. Vercel functions
      // accept request bodies up to 4.5 MB; images themselves are capped at 4 MB
      // in src/lib/uploads.ts, leaving room for the other form fields.
      bodySizeLimit: "4.5mb",
    },
  },
};

export default nextConfig;
