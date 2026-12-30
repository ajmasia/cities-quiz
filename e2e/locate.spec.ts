import { expect, test, type Page } from "@playwright/test";

import { countries, type Country } from "../src/data/countries";
import { exceptions } from "../src/data/exceptions";
import { newGame, type Position } from "../src/game/locate";

const pin = (page: Page) => page.locator(".map-pin");
const button = (page: Page, name: string) => page.getByRole("button", { name });

async function startGame(page: Page) {
  await page.goto("./");
  await button(page, "Play").click();
}

/** Starts a game whose first capital is the one of this country. */
async function startGameWith(page: Page, code: string, play: string) {
  const picks = Array.from({ length: 1000 }, (_, index) => index / 1000);
  const pick = picks.find(
    (value) => newGame(countries, 1, "normal", () => value).questions[0]?.code === code,
  )!;

  // Only the shuffle takes the fixed number: the map needs real ones to work.
  await button(page, play).evaluate((element: HTMLElement, value) => {
    const { random } = Math;

    Math.random = () => value;
    element.click();
    Math.random = random;
  }, pick);
}

/** The country whose capital is being asked. */
async function asked(page: Page): Promise<Country> {
  const question = await page.getByRole("heading", { level: 1 }).textContent();

  return countries.find(({ capital }) => question === `Where is ${capital.name.en}?`)!;
}

/** How far down a map of the world a latitude is, as the map draws it. */
const mercator = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360));

/** Taps the map on a place, once the map is still. */
async function tap(page: Page, { latitude, longitude }: Position) {
  await expect(page.locator(".map")).toHaveAttribute("data-bounds", /,/);

  const bounds = await page.locator(".map").getAttribute("data-bounds");
  const [west = 0, south = 0, east = 0, north = 0] = bounds!.split(",").map(Number);
  const canvas = page.locator(".map canvas");
  const { width, height } = (await canvas.boundingBox())!;

  await canvas.click({
    position: {
      x: ((longitude - west) / (east - west)) * width,
      y: ((mercator(north) - mercator(latitude)) / (mercator(north) - mercator(south))) * height,
    },
  });
}

/** Taps the map at its left or right edge, outside Europe. */
async function tapEdge(page: Page, edge: "left" | "right") {
  const canvas = page.locator(".map canvas");
  const { width, height } = (await canvas.boundingBox())!;

  await canvas.click({ position: { x: edge === "left" ? 2 : width - 2, y: height * 0.6 } });
}

/** Whether an element is whole inside the map, with nothing over it. */
async function expectInMap(page: Page, selector: string) {
  await expect(async () => {
    const map = (await page.locator(".map").boundingBox())!;
    const box = (await page.locator(selector).boundingBox())!;

    expect(box.x).toBeGreaterThanOrEqual(map.x);
    expect(box.y).toBeGreaterThanOrEqual(map.y);
    expect(box.x + box.width).toBeLessThanOrEqual(map.x + map.width);
    expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height);
  }).toPass();
  await page.locator(selector).click({ trial: true });
}

test("a player who finds every capital wins", async ({ page }) => {
  await startGame(page);

  for (let question = 1; question <= 10; question += 1) {
    await expect(page.getByText(`Capital ${question} of 10`)).toBeVisible();
    await expect(button(page, "Confirm")).toBeDisabled();

    const { code, name, capital } = await asked(page);

    await tap(page, capital);
    await button(page, "Confirm").click();

    const answer = page.getByRole("status");

    await expect(answer).toContainText(`Right! ${capital.name.en}, ${name.en}`);
    await expect(answer).toContainText(exceptions[code]?.note.en ?? "Your pin is");
    await expect(page.getByText("1,500 km left")).toBeVisible();
    await button(page, question < 10 ? "Next" : "See the result").click();
  }

  await expect(page.getByRole("heading", { name: "You won!" })).toBeVisible();
  await expect(page.getByText("10 of 10 capitals right")).toBeVisible();
  await button(page, "Play again").click();
  await expect(button(page, "Play")).toBeVisible();
});

test("a player who runs out of kilometres loses and sees what to review", async ({ page }) => {
  await startGame(page);

  const { capital, name } = await asked(page);
  const iceland = countries.find(({ code }) => code === "IS")!.capital;

  // The pin moves from the capital to the other side of the map before it is confirmed.
  await tap(page, capital);
  await tapEdge(page, capital.longitude < 10 ? "right" : "left");
  await expect(pin(page)).toHaveCount(1);
  await button(page, "Confirm").click();

  await expect(page.getByRole("status")).toContainText(`Missed. ${capital.name.en}`);
  await expectInMap(page, ".map-pin");
  await expectInMap(page, ".map-capital");

  while (await button(page, "Next").isVisible()) {
    await button(page, "Next").click();
    await tap(page, iceland);
    await button(page, "Confirm").click();
  }

  await expect(page.getByText("0 km left", { exact: true })).toBeVisible();
  await button(page, "See the result").click();
  await expect(page.getByRole("heading", { name: "Out of kilometres" })).toBeFocused();

  await expect(page.getByRole("listitem").first()).toContainText(`${capital.name.en}, ${name.en}`);
});

test("a whole game can be played with the keyboard alone", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();

  while (!(await button(page, "Play").evaluate((element) => element.matches(":focus")))) {
    await page.keyboard.press("Tab");
  }

  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Map of Europe" })).toBeFocused();

  // The pin stays at the centre while the map moves under it.
  await page.keyboard.press("+");
  await expect(pin(page)).toBeVisible();

  const bounds = await page.locator(".map[data-bounds]").getAttribute("data-bounds");
  const place = await pin(page).boundingBox();

  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".map[data-bounds]")).not.toHaveAttribute("data-bounds", bounds!);
  expect(await pin(page).boundingBox()).toEqual(place);

  // Holding the key does not skip the answer.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");

  for (let question = 1; question < 10; question += 1) {
    await expect(page.getByRole("button", { name: /Next|See the result/ })).toBeFocused();

    if (!(await button(page, "Next").isVisible())) break;

    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: "Map of Europe" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
  }

  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
});

for (const code of ["ME", "NL"]) {
  test(`the note for ${code} can be read whole`, async ({ page }) => {
    await page.goto("./");
    await button(page, "Español").click();
    await startGameWith(page, code, "Jugar");
    await tapEdge(page, "left");
    await button(page, "Confirmar").click();

    await expect(page.getByRole("status")).toContainText(exceptions[code]!.note.es);
    await expect(page.getByRole("status")).toBeInViewport({ ratio: 1 });
    await expectInMap(page, ".map-capital");
  });
}

test("the browser's own zoom keys place no pin", async ({ page }) => {
  await startGame(page);
  await page.keyboard.press("Control+=");

  await expect(button(page, "Confirm")).toBeDisabled();
});

test("easy names the country, and leaving a game asks first", async ({ page }) => {
  await page.goto("./");
  await page.getByText("All 45").click();
  await page.getByText("Easy").click();
  await button(page, "Play").click();

  await expect(page.getByText("Capital 1 of 45")).toBeVisible();
  await expect(page.getByText("6,750 km left")).toBeVisible();

  const question = await page.getByRole("heading", { level: 1 }).textContent();

  expect(countries.map(({ capital, name }) => `Where is ${capital.name.en}?${name.en}`)).toContain(
    question,
  );

  await button(page, "Leave").click();
  await button(page, "Keep playing").click();
  await expect(page.getByText("Capital 1 of 45")).toBeVisible();
  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await expect(page.getByRole("form", { name: "New game" })).toBeFocused();
});
