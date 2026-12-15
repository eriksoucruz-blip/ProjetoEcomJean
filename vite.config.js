import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),

    VitePWA({
      registerType: "prompt",

      manifest: {
        id: "/",
        name: "HMO - Importados e Acessórios",
        short_name: "HOM",

        description: "Loja de relógios e semijoias",

        start_url: "/",
        scope: "/",

        display: "standalone",

        background_color: "#303136",
        theme_color: "#020617",

        lang: "pt-BR",

        orientation: "any",

        categories: ["shopping", "lifestyle"],

        icons: [
          {
            src: "/pwa-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },
    }),
  ],
});
