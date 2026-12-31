import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Taps the map at its left edge, in the Atlantic: far from every capital. */
async function tapFar(page: Page) {
  const { height } = page.viewportSize()!;

  await page.locator(".map canvas").click({ position: { x: 2, y: height * 0.6 } });
}

test("a long result keeps Play again in view, and at the left of the globe on a wide window", async ({
  page,
  isMobile,
}) => {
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
  const list = card.getByRole("list");

  await expect(card).toBeVisible();

  const sizes = isMobile
    ? [
        [412, 839],
        [375, 553],
        [740, 360],
        [568, 320],
      ]
    : [
        [1920, 1080],
        [1280, 720],
        [900, 560],
      ];

  for (const [width = 0, height = 0] of sizes) {
    await page.setViewportSize({ width, height });
    await expect(button(page, "Play again")).toBeInViewport({ ratio: 1 });
    await expect(card.getByRole("heading", { level: 2 })).toBeInViewport({ ratio: 1 });
    // Only the list scrolls, and more than one line of it can be read.
    expect(await card.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
    expect((await list.boundingBox())!.height).toBeGreaterThan(60);

    if (isMobile) continue;

    const box = (await card.boundingBox())!;

    // Where the globe starts: see globeView in globe.ts.
    expect(box.x + box.width).toBeLessThan(width * 0.7 - Math.min(height * 0.9, width * 0.56) / 2);
  }

  // In the lowest window the list does not fit, and the keyboard reaches its end.
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await page.keyboard.press("Tab");
  await expect(list).toBeFocused();
  await page.keyboard.press("End");
  await expect(list.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
  await button(page, "Play again").click();
  await expect(button(page, "Play")).toBeVisible();
});
