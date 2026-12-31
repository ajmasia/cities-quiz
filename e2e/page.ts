import { expect, type Page } from "@playwright/test";

import type { Position } from "../src/game/locate";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** How far down a map of the world a latitude is, as the map draws it. */
const mercator = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360));

/** What the map shows, once it is still. */
export async function boundsOf(page: Page) {
  const bounds = await page.locator(".map[data-bounds]").getAttribute("data-bounds");
  const [west = 0, south = 0, east = 0, north = 0] = bounds!.split(",").map(Number);

  return { west, south, east, north };
}

/** Finds where the page draws each place, once the map is still. */
export async function placer(page: Page) {
  const { west, south, east, north } = await boundsOf(page);
  const { width, height } = (await page.locator(".map canvas").boundingBox())!;

  return ({ longitude, latitude }: Position) => ({
    // The map may show the place in another turn round the world.
    x: (((((longitude - west) % 360) + 360) % 360) / (east - west)) * width,
    y: ((mercator(north) - mercator(latitude)) / (mercator(north) - mercator(south))) * height,
  });
}

/** Taps the map on a place, once the map is still. */
export async function tap(page: Page, place: Position) {
  await expect(page.locator(".map")).toHaveAttribute("data-bounds", /,/);

  const pointOf = await placer(page);

  await page.locator(".map canvas").click({ position: pointOf(place) });
}
