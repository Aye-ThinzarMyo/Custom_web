import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";
import { demoAuth } from "./server/demoAuth.js";

export default defineConfig(({ mode }) => {
  // "" prefix: also read CHAT_IDENTITY_KEY. Only VITE_* values reach the browser.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), demoAuth(env.CHAT_IDENTITY_KEY), mode === "https" && basicSsl()],
    // lets you open the dev server through an https tunnel
    server: { allowedHosts: [".trycloudflare.com", ".ngrok-free.app"] },
  };
});
