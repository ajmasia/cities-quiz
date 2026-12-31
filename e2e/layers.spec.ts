import { expect, test, type Page } from "@playwright/test";

import { DEFAULT_DISTANCES } from "../src/game/distances";
import { heatColors } from "../src/game/heat";
import { newGame } from "../src/game/locate";
import { boundsOf, button, placer, tap } from "./page";

const FILES = /\/rivers-|\/relief\//;

const layer = (page: Page, name: string) => page.getByRole("checkbox", { name, exact: true });

async function startGame(page: Page) {
  await page.goto("./");
  await button(page, "Play").click();
  await boundsOf(page);
}

const chooseLayers = (page: Page, layers: string) =>
  page.addInitScript((value) => localStorage.setItem("cities-quiz-layers", value), layers);

/** The files of the layers that the page asks for from now on. */
function watchFiles(page: Page) {
  const files: string[] = [];

  page.on("request", (request) => {
    if (FILES.test(request.url())) files.push(request.url());
  });

  return files;
}

test("the layers are turned on in a game, which goes on, and are kept", async ({
  page,
  baseURL,
}) => {
  const files = watchFiles(page);

  await startGame(page);

  const question = await page.getByRole("heading", { level: 1 }).textContent();

  await page.locator(".map canvas").click({ position: { x: 2, y: 400 } });

  const place = await page.locator(".map-pin").boundingBox();

  await button(page, "Map").click();
  await expect(layer(page, "Borders")).toBeChecked();
  await expect(layer(page, "Rivers and lakes")).not.toBeChecked();
  await expect(layer(page, "Relief")).not.toBeChecked();
  expect(files).toEqual([]);

  await layer(page, "Relief").click();
  await expect.poll(() => files.length).toBeGreaterThan(0);
  expect(files.filter((url) => !url.includes("/relief/"))).toEqual([]);
  await layer(page, "Rivers and lakes").click();
  await expect.poll(() => files.filter((url) => url.includes("/rivers-")).length).toBe(1);
  await layer(page, "Borders").click();
  expect(files.filter((url) => !url.startsWith(baseURL!))).toEqual([]);

  // The button also closes it, with the focus still on a layer.
  await button(page, "Map").click();
  await expect(layer(page, "Relief")).toBeHidden();
  await button(page, "Map").click();
  await expect(layer(page, "Relief")).toBeVisible();

  // The same game goes on.
  await page.keyboard.press("Escape");
  await expect(layer(page, "Relief")).toBeHidden();
  await expect(button(page, "Map")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(question!);
  expect(await page.locator(".map-pin").boundingBox()).toEqual(place);
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText("Your pin is");

  await page.reload();
  await button(page, "Play").click();
  await boundsOf(page);
  await button(page, "Map").click();
  await expect(layer(page, "Borders")).not.toBeChecked();
  await expect(layer(page, "Rivers and lakes")).toBeChecked();
  await expect(layer(page, "Relief")).toBeChecked();
});

/** Plays Spain first with a pin in Barcelona, and reads its answer and the colour the map gives it. */
async function missSpain(page: Page) {
  await page.goto("./");

  const picks = Array.from({ length: 1000 }, (_, index) => index / 1000);
  const pick = picks.find(
    (value) =>
      newGame("europe", 1, "normal", DEFAULT_DISTANCES, () => value).questions[0]?.code === "ES",
  )!;

  // Only the shuffle takes the fixed number: the map needs real ones to work.
  await button(page, "Play").evaluate((element: HTMLElement, value) => {
    const { random } = Math;

    Math.random = () => value;
    element.click();
    Math.random = random;
  }, pick);

  await tap(page, { latitude: 41.4, longitude: 2.1 });
  await button(page, "Confirm").click();

  const answer = await page.getByRole("status").textContent();

  // The camera has moved, and the picture is taken once the country is drawn.
  await expect(page.locator(".map")).toHaveAttribute("data-bounds", /,/);

  // The count starts one render after the answer.
  const left = await page.getByText(/km left/).textContent();
  const { x, y } = (await placer(page))({ latitude: 40.2, longitude: -1.2 });
  const picture = (
    await page.screenshot({ clip: { x, y, width: 1, height: 1 }, scale: "css" })
  ).toString("base64");

  const color = await page.evaluate(async (data) => {
    const image = await createImageBitmap(
      await (await fetch(`data:image/png;base64,${data}`)).blob(),
    );
    const context = new OffscreenCanvas(1, 1).getContext("2d")!;

    context.drawImage(image, 0, 0);

    return [...context.getImageData(0, 0, 1, 1).data];
  }, picture);

  return { answer, left, color };
}

test("with no borders, a guess, its colour and its kilometres are the same", async ({ page }) => {
  const usual = await missSpain(page);

  await chooseLayers(page, "");

  const withNone = await missSpain(page);

  expect(usual.answer).toContain("Missed. Madrid, Spain");
  expect(withNone).toEqual(usual);

  // It is the orange of a miss of this size, over the land.
  const orange = [1, 3, 5].map((at) => Number.parseInt(heatColors.far.slice(at, at + 2), 16));

  for (const [index, byte] of orange.entries()) {
    expect(Math.abs(withNone.color[index]! - byte)).toBeLessThan(60);
  }
});

test("a layer that cannot be loaded says so, stops nothing and can be tried again", async ({
  page,
}) => {
  await page.route(FILES, (route) => route.fulfill({ status: 404 }));

  await chooseLayers(page, "borders,rivers,relief");
  await startGame(page);
  await button(page, "Map").click();

  const alerts = page.getByRole("alert");

  await expect(alerts).toHaveText([/rivers could not be loaded/, /relief could not be loaded/]);
  await page.locator(".map canvas").click({ position: { x: 2, y: 400 } });
  await expect(page.locator(".map-pin")).toBeVisible();

  // It fails again, and then the connection is back.
  await button(page, "Map").click();
  await button(page, "Try again").last().press("Enter");
  await expect(alerts).toHaveCount(2);

  await page.unroute(FILES);

  const found = page.waitForResponse((response) => response.url().includes("/relief/"));

  await button(page, "Try again").last().press("Enter");
  expect((await found).status()).toBe(200);
  await expect(alerts).toHaveCount(1);
  await expect(layer(page, "Relief")).toBeFocused();
  await button(page, "Try again").press("Enter");
  await expect(alerts).toHaveCount(0);
  await expect(layer(page, "Rivers and lakes")).toBeFocused();
});

test("in Reverse, the numbers answer nothing while the panel is open", async ({ page }) => {
  await chooseLayers(page, "borders,rivers,relief");
  await page.goto("./");
  await page.getByText("Reverse", { exact: true }).click();
  await button(page, "Play").click();
  await boundsOf(page);

  // It has nothing over it, and the choices are for the keys.
  await expect(page.locator(".map-asked")).toBeInViewport({ ratio: 1 });
  await button(page, "Map").click();
  await layer(page, "Rivers and lakes").click();
  await page.keyboard.press("1");
  await expect(page.locator(".choices button").first()).toBeEnabled();
  await expect(layer(page, "Relief")).toBeVisible();

  await page.keyboard.press("Escape");
  await page.keyboard.press("1");
  await expect(page.locator(".choices button").first()).toBeDisabled();
});

test("a game does not begin with the failures of the last one", async ({ page }) => {
  await page.route(FILES, (route) => route.fulfill({ status: 404 }));
  await chooseLayers(page, "borders,rivers,relief");
  await startGame(page);
  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  // The relief fades on the globe, and goes on asking for pictures: see `LAYER_FADE`.
  await page.waitForTimeout(2000);
  await page.unroute(FILES);

  const rivers = page.waitForResponse((response) => response.url().includes("/rivers-"));

  await button(page, "Play").click();
  expect((await rivers).ok()).toBe(true);
  await boundsOf(page);
  await button(page, "Map").click();
  await expect(layer(page, "Relief")).toBeChecked();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("the layers of the last visit do not delay the start", async ({ page }) => {
  // They never answer.
  await page.route(FILES, () => {});
  await chooseLayers(page, "rivers,relief");
  await page.goto("./");
  await button(page, "Play").click();
  await page.locator(".map canvas").click({ position: { x: 2, y: 400 } });
  await expect(page.locator(".map-pin")).toBeVisible();
});

for (const size of [
  { width: 1280, height: 720 },
  { width: 412, height: 839 },
  { width: 375, height: 553 },
  { width: 667, height: 375 },
]) {
  test(`the panel is in view and works with the keyboard at ${size.width}x${size.height}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);
    // With both messages it is at its tallest.
    await page.route(FILES, (route) => route.abort());
    await chooseLayers(page, "borders,rivers,relief");
    await startGame(page);
    await expect(layer(page, "Borders")).toBeHidden();

    // A pin, so that there is where to go after the panel, and past the two buttons of the zoom.
    await page.keyboard.press("Enter");

    for (let times = 0; times < 3; times += 1) await page.keyboard.press("Tab");

    await expect(button(page, "Map")).toBeFocused();
    await expect(button(page, "Map")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toHaveCount(2);
    await expect(page.locator(".map-panel")).toBeInViewport({ ratio: 1 });

    await page.keyboard.press("Tab");
    await expect(layer(page, "Borders")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(layer(page, "Borders")).not.toBeChecked();

    for (let times = 0; times < 4; times += 1) await page.keyboard.press("Tab");

    const last = button(page, "Try again").last();

    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });

    // Going on to the rest of the page leaves nothing over the map.
    await page.keyboard.press("Tab");
    await expect(button(page, "Confirm")).toBeFocused();
    await expect(page.locator(".map-panel")).toBeHidden();
  });
}
