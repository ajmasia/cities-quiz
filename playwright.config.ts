import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 4173);
// The path of the published site: the tests run where the players do.
const baseURL = `http://localhost:${port}/cities-quiz/`;

// The graphics card of a Mac draws the map with almost no work for the processor. CI has none.
const args = [
  "--disable-audio-output",
  ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
];

// The browser lets the page sound from the first moment, so the start opens by itself.
const launchOptions = { args: [...args, "--autoplay-policy=no-user-gesture-required"] };

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  // With no graphics card, as in CI, a map that fills the window takes its time to be drawn.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  // Without animations, the map is where it will be as soon as it moves.
  use: {
    baseURL,
    trace: "retain-on-failure",
    contextOptions: { reducedMotion: "reduce" },
    launchOptions: { args },
  },
  projects: [
    { name: "desktop", grepInvert: /@enter/, use: { ...devices["Desktop Chrome"], launchOptions } },
    { name: "phone", grepInvert: /@enter/, use: { ...devices["Pixel 7"], launchOptions } },
    // As most players find it: no sound before a tap, so the start waits for "Enter".
    { name: "desktop-enter", grep: /@enter/, use: { ...devices["Desktop Chrome"] } },
    { name: "phone-enter", grep: /@enter/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: baseURL,
  },
});
