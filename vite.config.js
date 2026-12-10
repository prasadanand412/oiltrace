import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "OILTRACE_");
  const proxy = {
    "/api": {
      target: env.OILTRACE_PROXY_TARGET || "http://127.0.0.1:8001",
      rewrite: (url) => url.replace(/^\/api(?=\/|$)/, ""),
    },
  };

  return {
    plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
    server: { proxy },
    preview: { proxy },
    build: { chunkSizeWarningLimit: 1100 },
  };
});
