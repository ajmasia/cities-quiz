import { expect, test, type Page } from "@playwright/test";

import { countriesOf } from "../src/data/countries";

const europe = countriesOf("europe");

const mapOf = (page: Page) => page.getByRole("region", { name: /^Map: / });

async function openMap(page: Page) {
  await page.goto("./");
  await expect(mapOf(page)).toBeVisible();
}

/** The map takes its first moves from a game. */
async function startGame(page: Page) {
  await openMap(page);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

/** Leaves out what changes with the focus and not with the map. */
const mapOnly = ".map-zoom { opacity: 0 !important } canvas { outline: none !important }";

/** Waits until the map stops changing and returns what it looks like. */
async function settledMap(page: Page): Promise<string> {
  let previous = "";

  await expect(async () => {
    const current = (await mapOf(page).screenshot({ style: mapOnly })).toString("base64");
    const isSettled = current === previous;

    previous = current;
    expect(isSettled).toBe(true);
  }).toPass({ intervals: [250] });

  return previous;
}

async function expectChange(page: Page, action: () => Promise<void>) {
  const before = await settledMap(page);

  await action();
  expect(await settledMap(page)).not.toBe(before);
}

/** The names of the capitals outside the map's view. */
async function hiddenCapitals(page: Page): Promise<string[]> {
  const bounds = await page.locator(".map").getAttribute("data-bounds");
  const [west = 0, south = 0, east = 0, north = 0] = (bounds ?? "").split(",").map(Number);

  return europe
    .filter(
      ({ capital: { longitude, latitude } }) =>
        longitude < west || longitude > east || latitude < south || latitude > north,
    )
    .map(({ capital }) => capital.name.en);
}

for (const size of [
  { width: 1920, height: 950 },
  { width: 844, height: 390 },
]) {
  test(`all of Europe is in view at ${size.width}x${size.height}`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);
    await startGame(page);
    await settledMap(page);
    await expect(mapOf(page)).toBeInViewport({ ratio: 0.99 });
    expect(await hiddenCapitals(page)).toEqual([]);

    // Into the south-west corner, and back out.
    await mapOf(page).focus();

    for (const key of ["+", "+", "ArrowLeft", "ArrowDown"]) {
      await expectChange(page, () => page.keyboard.press(key));
    }

    expect(await hiddenCapitals(page)).toContain("Moscow");

    const zoomOut = page.getByRole("button", { name: "Zoom out" });

    await zoomOut.click();
    await settledMap(page);
    await zoomOut.click();
    await settledMap(page);
    await expect(zoomOut).toBeDisabled();

    expect(await hiddenCapitals(page)).toEqual([]);
  });
}

test("the map moves and zooms with the mouse", async ({ page, isMobile }) => {
  test.skip(isMobile, "a phone has no mouse");
  await startGame(page);
  await mapOf(page).hover();

  await expectChange(page, () => page.mouse.wheel(0, -400));

  await expectChange(page, async () => {
    await page.mouse.down();
    await page.mouse.move(400, 400, { steps: 5 });
    await page.mouse.up();
  });
});

test("the map moves and zooms by touch", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a desktop has no touch");
  await startGame(page);

  const box = await mapOf(page).boundingBox();
  const client = await page.context().newCDPSession(page);
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;

  // Each finger goes from its first position to its last one in ten steps.
  const swipe = async (fingers: { from: number; to: number }[]) => {
    for (let step = 0; step <= 10; step += 1) {
      await client.send("Input.dispatchTouchEvent", {
        type: step === 0 ? "touchStart" : "touchMove",
        touchPoints: fingers.map(({ from, to }, id) => ({
          id,
          x: x + from + ((to - from) * step) / 10,
          y,
        })),
      });
    }

    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };

  await expectChange(page, () =>
    swipe([
      { from: -30, to: -120 },
      { from: 30, to: 120 },
    ]),
  );

  await expectChange(page, () => swipe([{ from: 80, to: -80 }]));
});

test("the map moves and zooms with the keyboard and its buttons", async ({ page }) => {
  await startGame(page);
  await mapOf(page).focus();

  await expectChange(page, () => page.keyboard.press("+"));
  await expectChange(page, () => page.keyboard.press("ArrowRight"));
  await expectChange(page, () => page.getByRole("button", { name: "Zoom out" }).press("Enter"));
  await expectChange(page, () => page.getByRole("button", { name: "Zoom in" }).press("Enter"));
});

test("the map loads without asking any other site", async ({ page, baseURL }) => {
  const requests: string[] = [];

  page.on("request", (request) => requests.push(request.url()));
  await openMap(page);
  await settledMap(page);

  expect(requests.some((url) => url.includes("borders"))).toBe(true);

  expect(
    requests.filter((url) => ![new URL(baseURL!).origin, "null"].includes(new URL(url).origin)),
  ).toEqual([]);
});

test("the map takes the language the player chooses", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "Español" }).click();

  await expect(page.getByRole("region", { name: "Mapa: Todo el mundo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Jugar" })).toBeVisible();
});

test("the page says that the game is loading", async ({ page }) => {
  let load = () => {};

  const isAllowed = new Promise<void>((resolve) => {
    load = resolve;
  });

  await page.route("**/borders*", async (route) => {
    await isAllowed;
    await route.continue();
  });
  await page.goto("./");

  await expect(page.getByRole("status")).toHaveText("Loading the game…");
  load();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toBeHidden();
});

test("a map that cannot be loaded gives a message", async ({ page }) => {
  await page.route("**/borders*", (route) => route.abort());
  await page.goto("./");

  await expect(page.getByRole("alert")).toContainText("The map could not be loaded");
});

test("a browser without WebGL gives a message", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("./");

  await expect(page.getByRole("alert")).toContainText("This browser cannot draw the map");
});
