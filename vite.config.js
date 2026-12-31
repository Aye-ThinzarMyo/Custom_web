import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === "https" && basicSsl()],
  // lets you open the dev server through an https tunnel
  server: { allowedHosts: [".trycloudflare.com", ".ngrok-free.app"] },
}));
