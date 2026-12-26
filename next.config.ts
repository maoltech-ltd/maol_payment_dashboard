import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This repo sits beside others with their own lockfiles.
  turbopack: { root: __dirname },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
