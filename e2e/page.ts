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

/**
 * Where the camera is, and the pixel of its centre. The page does not publish it while it moves, so it
 * is read from the ref that React keeps.
 */
export const cameraOf = (page: Page) =>
  page.locator(".map").evaluate((element) => {
    interface Hook {
      memoizedState?: { current?: { getMap?: () => MapLibre } };
      next?: Hook;
    }

    interface Fiber {
      memoizedState?: Hook;
      return?: Fiber;
    }

    interface MapLibre {
      getZoom: () => number;
      getCenter: () => { lng: number; lat: number };
      project: (place: unknown) => { x: number; y: number };
    }

    const key = Object.keys(element).find((name) => name.startsWith("__reactFiber"))!;
    let fiber = (element as unknown as Record<string, Fiber | undefined>)[key];

    for (; fiber; fiber = fiber.return) {
      for (let hook = fiber.memoizedState; hook && "next" in hook; hook = hook.next) {
        const map = hook.memoizedState?.current?.getMap?.();

        if (map) {
          const { lng, lat } = map.getCenter();
          const { x, y } = map.project([lng, lat]);

          return { zoom: map.getZoom(), longitude: lng, latitude: lat, x, y };
        }
      }
    }

    throw new Error("The page has no map");
  });

/** Stops the clock of the page, which has to be installed. Only `page.clock.runFor` moves it then. */
export const stopClock = async (page: Page) =>
  page.clock.pauseAt(await page.evaluate(() => Date.now() + 100));

/** Checks that the map goes from where it is to the next question little by little. */
export async function expectNoJump(page: Page, goOn: () => Promise<void>) {
  await stopClock(page);

  const places = [await cameraOf(page)];

  await goOn();

  for (let step = 0; step < 50; step += 1) {
    await page.clock.runFor(16);
    places.push(await cameraOf(page));
  }

  for (const axis of ["zoom", "longitude", "latitude"] as const) {
    const way = Math.abs(places.at(-1)![axis] - places[0]![axis]);
    const steps = places
      .slice(1)
      .map((place, index) => Math.abs(place[axis] - places[index]![axis]));

    expect(Math.max(...steps), axis).toBeLessThan(Math.max(way * 0.2, 0.01));
  }

  // It has moved: the answer had taken it somewhere else.
  expect(Math.abs(places.at(-1)!.zoom - places[0]!.zoom)).toBeGreaterThan(0.2);
}

/** The same, from an answer with the pin as far from Europe as the window lets, which takes the map out. */
export async function expectNoJumpFromFar(page: Page, isMobile: boolean) {
  await boundsOf(page);

  const { width, height } = page.viewportSize()!;
  const position = isMobile ? { x: width / 2, y: height * 0.8 } : { x: width - 80, y: height / 2 };

  await page.locator(".map canvas").click({ position });
  await button(page, "Confirm").click();
  await page.waitForTimeout(1500);
  await boundsOf(page);
  await expectNoJump(page, () => button(page, "Next").click());
}

/** Taps the map on a place, once the map is still. */
export async function tap(page: Page, place: Position) {
  await expect(page.locator(".map")).toHaveAttribute("data-bounds", /,/);

  const pointOf = await placer(page);

  await page.locator(".map canvas").click({ position: pointOf(place) });
}
