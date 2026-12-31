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

test("the text under the title takes one line, no wider than the logo and the name", async ({
  page,
  isMobile,
}) => {
  await page.goto("./");

  const sizes = isMobile ? [360, 412, 600] : [900, 1280, 1920];

  for (const language of ["English", "Español"]) {
    await page.getByRole("button", { name: language }).click();

    for (const width of sizes) {
      await page.setViewportSize({ width, height: 850 });

      const logo = (await page.locator(".brand img").boundingBox())!;
      const name = (await page.locator(".brand h1").boundingBox())!;
      const line = (await page.locator(".title p").boundingBox())!;

      expect(line.height).toBeLessThan(30);
      expect(line.x).toBeGreaterThanOrEqual(logo.x);
      expect(line.x + line.width).toBeLessThanOrEqual(name.x + name.width);
    }
  }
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
