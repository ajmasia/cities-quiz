import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/cities-quiz/",
  // An unknown path is a 404, as on GitHub Pages, and not the start page.
  appType: "mpa",
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["{src,scripts}/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test-setup.ts"],
  },
});
