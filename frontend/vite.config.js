import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const root = path.dirname(fileURLToPath(import.meta.url));
const browserCloseGraceMs = 4000;

function closeWhenBrowserCloses() {
  return {
    name: "close-when-browser-closes",
    configureServer(server) {
      let browserOpened = false;
      let timer = null;

      server.ws.on("connection", (socket) => {
        browserOpened = true;
        clearTimeout(timer);
        timer = null;
        socket.on("close", () => {
          if (server.ws.clients.size > 0) return;
          clearTimeout(timer);
          timer = setTimeout(() => {
            timer = null;
            if (!browserOpened || server.ws.clients.size > 0) return;
            server.config.logger.info("Webbläsaren stängdes. Stänger gränssnitt och API.");
            process.exit(0);
          }, browserCloseGraceMs);
        });
      });
    },
  };
}

export default defineConfig({
  root,
  envDir: path.resolve(root, ".."),
  plugins: [react(), closeWhenBrowserCloses()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
