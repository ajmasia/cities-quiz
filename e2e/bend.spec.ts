import { expect, test, type Page } from "@playwright/test";

import { AREAS, type Area } from "../src/data/countries";
import { messages } from "../src/i18n/messages";
import { centreOf, regions } from "../src/map/camera";
import { button, cameraOf, stopClock } from "./page";

test.use({ contextOptions: { reducedMotion: "no-preference" } });

const DESKTOP = { width: 1280, height: 800 };

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * Land only where no fold lets the player see it near the centre of the globe. It is in strips as wide
 * as they can be: the large pieces of a flat map are the ones that cross the globe.
 */
function farLand(area: Area) {
  const { lng, lat } = centreOf(DESKTOP, regions[area]);
  const features = [];

  const isFar = (longitude: number, latitude: number) => {
    const turn = Math.cos(radians(longitude - lng));
    const near =
      Math.sin(radians(lat)) * Math.sin(radians(latitude)) +
      Math.cos(radians(lat)) * Math.cos(radians(latitude)) * turn;

    return near < Math.cos(radians(80)) || (Math.abs(latitude) > 65 && turn < -0.5);
  };

  for (let south = -80; south < 80; south += 4) {
    for (let west = -180; west < 180; west += 4) {
      let east = west;

      while (east < 180 && isFar(east + 2, south + 2)) east += 4;

      if (east === west) continue;

      const north = south + 4;
      const corners = [
        [west, south],
        [east, south],
        [east, north],
        [west, north],
        [west, south],
      ];

      features.push({
        type: "Feature",
        properties: { code: "far" },
        geometry: { type: "Polygon", coordinates: [corners] },
      });
      west = east;
    }
  }

  return { type: "FeatureCollection", features };
}

/** Opens the start with an area chosen, and nothing over the map but the button to press. */
async function open(page: Page, area: Area, way: "explore" | "locate" | "reverse" = "explore") {
  await page.route(/borders.*\.json/, (route) => route.fulfill({ json: farLand(area) }));
  await page.clock.install();
  await page.goto("./");
  await page.getByText(messages.en[way], { exact: true }).first().click();
  await page.getByText(messages.en.areas[area], { exact: true }).click();
  await page.addStyleTag({
    content: ".map > :not(:first-child), .map::after, .page > :not(.map) { opacity: 0 !important }",
  });
}

/** How many pixels of land there are around the centre of the globe. */
async function landAtCentre(page: Page) {
  const { x, y, zoom, latitude } = await cameraOf(page);
  const { width, height } = page.viewportSize()!;
  const globe = (512 * 2 ** zoom) / (2 * Math.PI * Math.cos(radians(latitude)));
  // The camera is one and a half times the height of the window away, and what is far looks smaller.
  const seen = globe / (1 + globe / (1.5 * height));
  const radius = Math.min(seen * 0.55, width * 0.4, height * 0.35);
  const picture = await page.screenshot({
    clip: { x: x - radius, y: y - radius, width: 2 * radius, height: 2 * radius },
    scale: "css",
  });

  return page.evaluate(async (data) => {
    const response = await fetch(`data:image/png;base64,${data}`);
    const image = await createImageBitmap(await response.blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;

    context.drawImage(image, 0, 0);

    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    let land = 0;

    // The land is much greener than the sea, and the light on the edge of the globe is grey.
    for (let at = 0; at < pixels.length; at += 4) {
      const across = (at / 4) % image.width;
      const down = Math.floor(at / 4 / image.width);
      // The corners of the picture are too near the edge of the globe.
      const isInside =
        Math.hypot(across - image.width / 2, down - image.height / 2) < image.width / 2;

      if (isInside && pixels[at + 1]! > 95 && pixels[at]! < 60) land += 1;
    }

    return land;
  }, picture.toString("base64"));
}

/** Looks at the globe on every step while it is over the area. Before that, it may show the far land. */
async function expectNoFold(page: Page, area: Area, from: number, to: number) {
  const { lng, lat } = centreOf(DESKTOP, regions[area]);
  const found: string[] = [];
  let looks = 0;

  await page.clock.runFor(from);

  for (let time = from; time <= to; time += 50) {
    const { longitude, latitude } = await cameraOf(page);
    const turn = Math.abs(((((longitude - lng + 180) % 360) + 360) % 360) - 180);

    if (Math.hypot(turn, latitude - lat) < 20) {
      const land = await landAtCentre(page);

      looks += 1;

      if (land > 0) found.push(`${land} pixels at ${time} ms`);
    }

    await page.clock.runFor(50);
  }

  expect(looks).toBeGreaterThan(8);
  expect(found).toEqual([]);
}

test("nothing folds on leaving with the map closer and moved", async ({ page }) => {
  const area = "europe";

  await open(page, area);
  await page.locator(".start-card .action:not(.action-quiet)").click();
  await expect(page.locator(".map[data-bounds]")).toBeAttached();

  const { zoom, longitude } = await cameraOf(page);

  await button(page, "Zoom in").click();
  await expect.poll(async () => (await cameraOf(page)).zoom).toBeGreaterThan(zoom + 0.9);
  await page.locator(".map canvas").press("ArrowRight");
  await expect.poll(async () => (await cameraOf(page)).longitude).toBeGreaterThan(longitude + 5);
  await stopClock(page);
  await button(page, "Leave").click();
  await expectNoFold(page, area, 300, 1700);
});

test("nothing folds on leaving halfway through the flight", async ({ page }) => {
  const area = "europe";

  await open(page, area);
  await page.waitForTimeout(3000);
  await stopClock(page);
  await page.locator(".start-card .action:not(.action-quiet)").click();
  await page.clock.runFor(2100);
  await button(page, "Leave").click();
  await expectNoFold(page, area, 50, 1500);
});

const WAYS = ["explore", "locate", "reverse"] as const;

for (const [index, area] of AREAS.entries()) {
  // The three ways leave with the same flight, so each one takes two areas.
  const way = WAYS[index % WAYS.length]!;

  test(`nothing of the far side is seen over the near one on leaving ${way} in ${area}`, async ({
    page,
  }) => {
    await open(page, area, way);
    await page.locator(".start-card .action:not(.action-quiet)").click();
    await expect(page.locator(".map[data-bounds]")).toBeAttached();
    await stopClock(page);
    await button(page, "Leave").click();

    // A game asks first.
    if (way !== "explore") {
      await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
    }

    await expectNoFold(page, area, 300, 1700);
  });

  test(`nothing of the far side is seen over the near one on the way to ${area}`, async ({
    page,
  }) => {
    await open(page, area);
    await page.waitForTimeout(3000);
    await stopClock(page);
    await page.locator(".start-card .action:not(.action-quiet)").click();
    await expectNoFold(page, area, 1700, 2900);
  });
}
