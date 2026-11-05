import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Tauri espera un puerto fijo y no debe tapar los errores de Rust.
export default defineConfig({
  plugins: [react()],
  // Rutas relativas: el build funciona en cualquier subcarpeta y dentro de Tauri.
  base: "./",
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  envPrefix: ["VITE_", "TAURI_ENV_"],
  build: {
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: "node",
  },
});
