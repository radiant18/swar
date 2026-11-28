import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Swar",
    short_name: "Swar",
    description: "Your voice, understood.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffeb",
    theme_color: "#ffffeb",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
