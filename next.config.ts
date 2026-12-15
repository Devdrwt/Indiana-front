import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ne pas annoncer la techno serveur (en-tête X-Powered-By).
  poweredByHeader: false,
};

export default nextConfig;
