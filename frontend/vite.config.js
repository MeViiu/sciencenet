import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev: /api jest proxy'owane do FastAPI (bez problemów z CORS)
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, proxy: { "/api": "http://127.0.0.1:8000" } },
});
