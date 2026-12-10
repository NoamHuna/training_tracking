import type { NextConfig } from "next";

// Safety instructions sent to the browser with every page. They change
// nothing on screen.
const securityHeaders = [
  // Never show the app inside another website (a fake site could trick a
  // coach into clicking buttons here).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Never guess a file's type: a file is handled only as the type we send.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Do not tell other websites which page of the app a link came from.
  { key: "Referrer-Policy", value: "same-origin" },
  // On the server: always use the encrypted connection (https).
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Let a phone on the same Wi-Fi use the dev server through the computer's
  // address (any numeric address, or a name ending in .local). Without this,
  // the page loads but its buttons do nothing. Development only.
  allowedDevOrigins: ["*.*.*.*", "*.local"],
  // No Next.js badge in the corner during development: on a phone it covers buttons.
  // Errors are still shown.
  devIndicators: false,
  experimental: {
    // Development only: by default the dev server sends extra debug data over
    // a live connection (WebSocket), and the page waits for it before showing
    // the answer of a button. iPhone Safari on the home Wi-Fi drops that
    // connection, so a button like "שליחת קוד למייל" never answers.
    reactDebugChannel: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
