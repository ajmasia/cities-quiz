// Writes every file that comes from the logo. Run it with `npm run logo` after changing src/logo.svg.
import { readFileSync, writeFileSync } from "node:fs";

import { chromium } from "@playwright/test";

import { inScheme, sourcePath, svgFiles } from "./logo-files.ts";

const background = "#eaf3f6";

// Android crops a maskable icon to a circle of 80% of its width, so its logo is smaller.
const homeScreenIcons = [
  { path: "public/apple-touch-icon.png", size: 180, logoWidth: "76%" },
  { path: "public/icon-192.png", size: 192, logoWidth: "76%" },
  { path: "public/icon-512.png", size: 512, logoWidth: "76%" },
  { path: "public/icon-maskable-512.png", size: 512, logoWidth: "62%" },
];

const logo = readFileSync(sourcePath, "utf8");

for (const [path, content] of Object.entries(svgFiles(logo))) writeFileSync(path, content);

const image = `data:image/svg+xml,${encodeURIComponent(inScheme(logo, "light"))}`;
const browser = await chromium.launch();

try {
  const page = await browser.newPage();

  for (const { path, size, logoWidth } of homeScreenIcons) {
    await page.setViewportSize({ width: size, height: size });

    await page.setContent(
      `<body style="margin: 0; background: ${background} url('${image}') center / ${logoWidth} no-repeat">`,
    );

    await page.screenshot({ path });
  }
} finally {
  await browser.close();
}
