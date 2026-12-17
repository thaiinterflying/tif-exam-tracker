import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The legacy trial at the repository root has its own lockfile. Pin tracing to the
  // production app so Next does not treat the repository root as the workspace.
  outputFileTracingRoot: path.resolve(process.cwd()),
  experimental: {
    // Slips never pass through a Server Action; this cap covers metadata forms only.
    serverActions: { bodySizeLimit: "2mb" },
    // Enables forbidden()/unauthorized() to render the matching boundary screens.
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
