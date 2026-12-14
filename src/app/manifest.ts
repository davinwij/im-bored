import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "I'm Bored",
    short_name: "I'm Bored",
    description: "Little games for when you have nothing to do.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b1129",
    theme_color: "#0b1129",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Minefield", url: "/minefield" },
      { name: "Sea Battlefield", url: "/sea-battlefield" },
      { name: "Blackjack", url: "/blackjack" },
      { name: "Arcana Deck", url: "/arcana-deck" },
      { name: "Plinko", url: "/plinko" },
      { name: "Singapore Mahjong", url: "/singapore-mahjong" },
      {
        name: "Train Dispatcher",
        url: "/train-dispatcher",
        icons: [{ src: "/icons/train-dispatcher.png", sizes: "512x512", type: "image/png" }],
      },
    ],
  };
}
