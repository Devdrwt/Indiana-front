import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ne pas annoncer la techno serveur (en-tête X-Powered-By).
  poweredByHeader: false,

  // Défense en profondeur : nginx pose déjà ces en-têtes en production,
  // l'application les pose aussi si elle est servie autrement.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
