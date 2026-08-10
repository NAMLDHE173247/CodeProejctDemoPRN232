import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: true,
    proxy: {
      "/api": {
        target: "http://localhost:5001",
        // target: "http://10.0.0.13",
        changeOrigin: true,
        secure: false,
      },
      // Proxy SignalR Hub
      "/hubs": {
        target: "http://localhost:5001",
        // target: "http://10.0.0.13",
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      "^/((?!(src|node_modules|@vite|@id|@fs|@react-refresh|logo\\.png|vite\\.svg)).*)\\.(jpg|jpeg|png|gif|svg|webp)$": {
        target: "http://localhost:5001",
        // target: "http://10.0.0.13",
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
