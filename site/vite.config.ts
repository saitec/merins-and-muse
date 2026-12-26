import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({ base: "./", plugins: [react()], build: { assetsInlineLimit: 0, target: "es2022" }, server: { port: 5190, strictPort: true } });
