import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

import { farSide } from "./scripts/hide-far-side.ts";

export default defineConfig({
  base: "/cities-quiz/",
  // An unknown path is a 404, as on GitHub Pages, and not the start page.
  appType: "mpa",
  plugins: [react(), farSide()],
  // In development Vite would join it beforehand, and `farSide` would not see it.
  optimizeDeps: { exclude: ["maplibre-gl"] },
  test: {
    environment: "jsdom",
    include: ["{src,scripts}/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test-setup.ts"],
  },
});
