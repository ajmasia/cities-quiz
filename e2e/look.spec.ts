import { expect, test, type Page } from "@playwright/test";

import { AREAS, countriesOf } from "../src/data/countries";
import { messages } from "../src/i18n/messages";

/** How far down a map of the world a latitude is, as the map draws it. */
const mercator = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360));

async function boundsOf(page: Page) {
  const bounds = await page.locator(".map[data-bounds]").getAttribute("data-bounds");
  const [west = 0, south = 0, east = 0, north = 0] = bounds!.split(",").map(Number);

  return { west, south, east, north };
}

async function drag(page: Page, x: number, y: number) {
  const { width, height } = page.viewportSize()!;

  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.mouse.move(width / 2 + x, height / 2 + y, { steps: 5 });
  await page.mouse.up();
}

/** Checks that the globe turns, with two pictures of it. */
async function expectTurning(page: Page) {
  const look = () => page.locator(".map canvas").screenshot();

  // A globe that has just stopped may still be drawing.
  await page.waitForTimeout(2000);

  const before = await look();

  await page.waitForTimeout(1000);
  expect((await look()).equals(before)).toBe(false);
}

// The second one is a small phone with the bars of its browser.
for (const size of [undefined, { width: 375, height: 553 }]) {
  test(`no panel or button covers a capital when a game of any area starts${size ? " on a short phone" : ""}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(size !== undefined && !isMobile, "the size is the one of a phone");

    if (size) await page.setViewportSize(size);

    await page.goto("./");

    for (const area of AREAS) {
      await page.getByText(messages.en.areas[area], { exact: true }).click();
      await page.getByText("Easy").click();
      await page.getByRole("button", { name: "Play", exact: true }).click();

      const { west, south, east, north } = await boundsOf(page);
      const { width, height } = page.viewportSize()!;

      const places = countriesOf(area).map(({ capital: { name, longitude, latitude } }) => ({
        name: name.en,
        // The map may show the place in another turn round the world.
        x: (((((longitude - west) % 360) + 360) % 360) / (east - west)) * width,
        y: ((mercator(north) - mercator(latitude)) / (mercator(north) - mercator(south))) * height,
      }));

      const covered = await page.evaluate(
        (all) => all.filter(({ x, y }) => document.elementFromPoint(x, y)?.tagName !== "CANVAS"),
        places,
      );

      expect(covered, area).toEqual([]);
      await expect(page.getByRole("button", { name: "Zoom out" })).toBeDisabled();
      await page.getByRole("button", { name: "Leave" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
    }
  });
}

test("the map can be dragged with all of Europe in view, and never leaves it", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Play", exact: true }).click();

  const before = await boundsOf(page);

  for (let times = 0; times < 6; times += 1) await drag(page, -150, 0);

  await expect(async () => {
    const { west, east } = await boundsOf(page);

    expect(west).toBeGreaterThan(before.west + 10);
    // Its centre is still in Europe, that ends at 45 degrees.
    expect((west + east) / 2).toBeLessThanOrEqual(45.1);
  }).toPass();
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the game starts with a flight, and leaving it goes back to the globe", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("button", { name: "Play", exact: true }).click();

    // The map is still once the flight has landed, and it takes the pin.
    await expect(page.locator(".map[data-bounds]")).toBeAttached();
    await drag(page, 0, 0);
    await expect(page.locator(".map-pin")).toBeVisible();

    // The button is released over the question, out of the map, and the globe still turns later.
    await drag(page, 0, 40 - page.viewportSize()!.height / 2);

    await page.getByRole("button", { name: "Leave" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
    await expectTurning(page);
  });

  test("a game left while aiming with the keyboard leaves no pin in the next one", async ({
    page,
  }) => {
    await page.goto("./");
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.locator(".map[data-bounds]")).toBeAttached();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".map-pin")).toBeVisible();

    await page.getByRole("button", { name: "Leave" }).press("Enter");
    await page.getByRole("dialog").getByRole("button", { name: "Leave" }).press("Enter");
    await expect(page.locator(".map[data-bounds]")).not.toBeAttached();
    await page.getByRole("button", { name: "Play", exact: true }).press("Enter");
    await expect(page.locator(".map[data-bounds]")).toBeAttached();
    await expect(page.getByRole("button", { name: "Confirm" })).toBeDisabled();
  });

  test("pressing the start card or the right button leaves the globe turning", async ({ page }) => {
    await page.goto("./");

    // Until the card has come in, a press on its place can fall beside it.
    await page
      .getByRole("form", { name: "New game" })
      .evaluate((card) => Promise.all(card.getAnimations().map(({ finished }) => finished)));

    await page.getByText("Only the city is named.").hover();
    await page.mouse.down();
    await expectTurning(page);
    await page.mouse.up();

    await page.mouse.move(page.viewportSize()!.width * 0.7, 250);
    await page.mouse.down({ button: "right" });
    await expectTurning(page);
    await page.mouse.up({ button: "right" });
  });
});
