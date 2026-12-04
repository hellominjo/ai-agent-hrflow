import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HR FLOW AI Agent",
    short_name: "HR FLOW",
    description: "인사 규정과 급여, 요청을 하나로 연결하는 AI Agent",

    start_url: "/",
    scope: "/",

    display: "fullscreen",
    display_override: ["fullscreen", "standalone"],

    orientation: "portrait",

    background_color: "#40358e",
    theme_color: "#5949df",

    lang: "ko",

    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}