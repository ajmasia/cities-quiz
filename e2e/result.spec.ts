import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Taps the map at its left edge, in the Atlantic: far from every capital. */
async function tapFar(page: Page) {
  const { height } = page.viewportSize()!;

  await page.locator(".map canvas").click({ position: { x: 2, y: height * 0.6 } });
}

test("on a wide window a long result stays at the left of the globe", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a phone has the card over the globe");
  await page.goto("./");
  await page.getByText("All 45").click();
  await button(page, "Play").click();

  const next = page.locator(".panel output + .action");

  // At 500 km a miss, the 6750 of the start last for some fourteen capitals.
  for (let isLast = false; !isLast;) {
    await tapFar(page);
    await button(page, "Confirm").click();
    isLast = (await next.textContent()) === "See the result";
    // An answer waits longer than a double tap.
    await page.waitForTimeout(400);
    await next.click();
  }

  const card = page.locator(".result-card");

  await expect(card).toBeVisible();

  for (const [width, height] of [
    [1920, 1080],
    [1280, 720],
    [900, 560],
  ] as const) {
    await page.setViewportSize({ width, height });

    const box = (await card.boundingBox())!;

    // Where the globe starts: see globeView in globe.ts.
    expect(box.x + box.width).toBeLessThan(width * 0.7 - Math.min(height * 0.9, width * 0.56) / 2);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }

  // In the lowest window the list does not fit, and the card scrolls to its button.
  expect(await card.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await button(page, "Play again").click();
  await expect(button(page, "Play")).toBeVisible();
});
