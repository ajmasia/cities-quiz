import { expect, test, type Locator } from "@playwright/test";

import { button } from "./page";

const isShown = (list: Locator) => list.evaluate((element) => "scrolling" in element.dataset);

const thumbOf = (list: Locator) =>
  list.evaluate((element) => getComputedStyle(element).scrollbarColor.split(") ")[0]);

/** Checks that the bar shows when the list opens and when it scrolls, and that it goes each time. */
async function expectBar(list: Locator, scroll: () => Promise<unknown>) {
  await expect(list).toHaveAttribute("data-scrolling");
  await expect.poll(() => isShown(list)).toBe(false);
  expect(await thumbOf(list)).toBe("rgba(0, 0, 0, 0");

  const from = await list.evaluate((element) => element.scrollTop);

  await scroll();
  await expect(list).toHaveAttribute("data-scrolling");
  expect(await thumbOf(list)).not.toBe("rgba(0, 0, 0, 0");
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(from);
  await expect.poll(() => isShown(list)).toBe(false);
}

test("the bar of How to play and of the list of Explore is seen while they scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await page.goto("./");
  await button(page, "How to play").click();
  await expectBar(page.locator(".guide .scroller"), () => page.keyboard.press("PageDown"));
  await expect(button(page, "Close")).toBeInViewport({ ratio: 1 });

  // It opens at its start again.
  await button(page, "Close").click();
  await button(page, "How to play").click();
  await expect(page.getByText("Find each capital on the map.")).toBeInViewport();
  await button(page, "Close").click();

  await page.getByText("Explore", { exact: true }).click();
  await button(page, "Explore").click();
  await button(page, "Find a country or capital").click();

  const list = page.locator(".country-list .scroller");

  await expectBar(list, () => list.getByRole("button").last().focus());
});
