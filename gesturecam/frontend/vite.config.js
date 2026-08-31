import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    server: {
        port: 5173,
        host: true,
        proxy: {
            "/api": {
                target: "http://localhost:8000",
                changeOrigin: true,
            },
            "/ws": {
                target: "ws://localhost:8000",
                ws: true,
            },
            "/media": {
                target: "http://localhost:8000",
                changeOrigin: true,
            },
        },
    },
    worker: {
        format: "es",
    },
    build: {
        target: "esnext",
        rollupOptions: {
            output: {
                manualChunks: {
                    mediapipe: ["@mediapipe/tasks-vision"],
                    motion: ["motion"],
                },
            },
        },
    },
});
