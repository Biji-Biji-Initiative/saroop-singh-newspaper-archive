import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saroop Singh Archive",
    short_name: "Saroop Singh",
    description: "Saroop Singh's story, told from the newspaper clippings that name him.",
    start_url: "/",
    display: "standalone",
    background_color: "#ecece9",
    theme_color: "#ecece9",
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
