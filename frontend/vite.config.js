import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run build` writes the finished app into ../site,
// which is the folder the Spring Boot server serves.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "../site",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1000,
  },
  server: {
    host: true, // lets your phone reach `npm run dev` on the home network
  },
});
