import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // React ki /api calls Express server (port 5000) par jayengi
      "/api": { target: "http://localhost:5000", changeOrigin: true },
    },
  },
});
