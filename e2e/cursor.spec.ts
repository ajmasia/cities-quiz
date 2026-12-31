import { expect, test, type Page } from "@playwright/test";

import { button } from "./page";

test.beforeEach(({ isMobile }) => test.skip(isMobile, "a phone has no mouse"));

/** The hand that the player sees at this place. */
const cursorAt = (page: Page, x: number, y: number) =>
  page.evaluate(([left, top]) => getComputedStyle(document.elementFromPoint(left, top)!).cursor, [
    x,
    y,
  ] as const);

const EMPTY = [300, 500] as const;

/** Drags from a place over the question, and lets go out of the window. */
async function expectHand(page: Page, from: readonly [number, number], atRest: string) {
  await page.mouse.move(...from);
  expect(await cursorAt(page, ...from)).toBe(atRest);

  // A press that does not move is not a drag.
  await page.mouse.down();
  expect(await cursorAt(page, ...from)).toBe(atRest);
  await page.mouse.move(from[0] + 40, from[1] - 40, { steps: 4 });
  expect(await cursorAt(page, from[0] + 40, from[1] - 40)).toBe("grabbing");

  const top = page.locator(".question button, .title button").first();
  const box = (await top.boundingBox())!;

  await page.mouse.move(box.x + 5, box.y + 5, { steps: 4 });
  expect(await cursorAt(page, box.x + box.width / 2, box.y + box.height / 2)).toBe("grabbing");
  await page.mouse.move(-20, 300);
  await page.mouse.up();
  await expect(page.locator(".is-dragging")).toHaveCount(0);
  expect(await cursorAt(page, box.x + box.width / 2, box.y + box.height / 2)).toBe("pointer");
}

test("the globe and the map of a game are held with a closed hand", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();
  await expectHand(page, [900, 500], "grab");

  await button(page, "Play").click();
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
  await expectHand(page, EMPTY, "crosshair");

  // The pin has a hand of its own.
  await page.mouse.click(...EMPTY);

  const pin = (await page.locator(".map-pin").boundingBox())!;
  const place = [pin.x + pin.width / 2, pin.y + pin.height / 3] as const;

  await page.mouse.move(...place);
  expect(await cursorAt(page, ...place)).toBe("grab");
  await page.mouse.down();
  await page.mouse.move(place[0] + 60, place[1] - 60, { steps: 4 });
  await expect(page.locator(".is-dragging")).toHaveCount(1);
  expect(await cursorAt(page, place[0] + 60, place[1] - 60)).toBe("grabbing");
  await page.mouse.up();
  await expect(page.locator(".is-dragging")).toHaveCount(0);

  // In an answer nothing is put on the map.
  await button(page, "Confirm").click();
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
  await expectHand(page, [250, 300], "grab");
});

// In Reverse nothing is put or chosen on the map.
for (const [way, start, atRest] of [
  ["Explore", "Explore", "pointer"],
  ["Reverse", "Play", "grab"],
] as const) {
  test(`the map of ${way} is held with a closed hand`, async ({ page }) => {
    await page.goto("./");
    await page.getByText(way, { exact: true }).click();
    await button(page, start).click();
    await expect(page.locator(".map[data-bounds]")).toBeAttached();
    await expectHand(page, EMPTY, atRest);
  });
}
