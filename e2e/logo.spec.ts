import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  test(`the start page shows the logo with the game's name in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");

    const logo = page.locator(".start img");

    await expect(logo).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { name: "Cities Quiz" })).toBeInViewport({ ratio: 1 });
    expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });
}
