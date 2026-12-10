import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import process from "node:process";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const serviceKey = encodeURIComponent(env.EV_API_KEY || "");

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: {
      // shortcut: 개발 서버에서만 동작 (CORS 회피 + 키 숨김), 배포 시 서버리스 함수 등으로 옮겨야 함
      proxy: {
        "/ev-api": {
          target: "https://apis.data.go.kr",
          changeOrigin: true,
          rewrite: (p) =>
            p.replace(/^\/ev-api/, "/B552584/EvCharger") + `&serviceKey=${serviceKey}`,
        },
      },
    },
  };
});
