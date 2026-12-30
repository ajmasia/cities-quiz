import { expect, test } from "@playwright/test";

test("the start page shows the game's name and fits the screen", async ({ page }) => {
  await page.goto("./");

  await expect(page).toHaveTitle("Cities Quiz");
  await expect(page.getByRole("heading", { level: 1, name: "Cities Quiz" })).toBeInViewport();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(overflow).toBe(0);
});

test("every file the page asks for is found", async ({ page }) => {
  const failed: string[] = [];

  page.on("requestfailed", (request) => failed.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`);
  });

  await page.goto("./", { waitUntil: "networkidle" });

  // A headless browser does not ask for the icon by itself.
  const icon = await page
    .locator('link[rel="icon"]')
    .evaluate((link: HTMLLinkElement) => link.href);
  const response = await page.request.get(icon);

  expect(response.status()).toBe(200);
  expect(failed).toEqual([]);
});
