import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      // Cookiebot auto-blocking otherwise marks the app bundle as "preferences" and blocks the whole app until consent
      name: "cookiebot-ignore-app-bundle",
      transformIndexHtml: {
        order: "post",
        handler: (html) => html.replaceAll('<script type="module"', '<script type="module" data-cookieconsent="ignore"'),
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: ["html2canvas-pro", "jspdf"],
  },
})