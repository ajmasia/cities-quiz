import { expect, test } from "@playwright/test";

test("the start page shows the game's name and fits the screen", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Cities Quiz");
  await expect(page.getByRole("heading", { level: 1, name: "Cities Quiz" })).toBeInViewport();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );

  expect(overflow).toBe(0);
});
