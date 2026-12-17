import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: {
      host: "127.0.0.1",
      port: 5173,
      proxy: {
        // In development the UI calls /api/v1/... and Vite forwards it to FastAPI.
        "/api": { target: env.VITE_PROXY_TARGET || "http://localhost:8000", changeOrigin: true, timeout: 0 },
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (id.includes("@tiptap") || id.includes("prosemirror")) return "editor";
            if (id.includes("recharts") || id.includes("d3-")) return "charts";
            if (id.includes("react")) return "react";
          },
        },
      },
    },
  };
});
