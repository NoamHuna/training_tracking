import type { MetadataRoute } from "next";

// What the phone uses when the site is added to the home screen: the app's
// name under the icon, and opening full screen without the browser's address bar.
// The icons themselves are src/app/icon.png and src/app/apple-icon.png (iPhone).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "מעקב אימונים",
    short_name: "מעקב אימונים",
    lang: "he",
    dir: "rtl",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
