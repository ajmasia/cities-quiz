import { expect, test, type Page } from "@playwright/test";

import { countries, countriesOf, type Area, type Country } from "../src/data/countries";
import { exceptions } from "../src/data/exceptions";
import { DEFAULT_DISTANCES } from "../src/game/distances";
import { newGame, type Position } from "../src/game/locate";
import { sounds, type Sound } from "../src/sound/sounds";

const europe = countriesOf("europe");
const oceania = countriesOf("oceania");

const pin = (page: Page) => page.locator(".map-pin");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.beforeEach(({ page }) => page.addInitScript(recordNotes));

/** Keeps the pitch of every note the page plays, and none of its background: see `background.ts`. */
function recordNotes() {
  const notes: number[] = [];
  const { start } = OscillatorNode.prototype;

  OscillatorNode.prototype.start = function (this: OscillatorNode, when) {
    // The background is made of voices out of tune and of sines.
    if (this.type === "triangle" && this.detune.value === 0) notes.push(this.frequency.value);

    start.call(this, when);
  };

  Object.assign(window, { notes });
}

/** Checks which sounds have played since the last time. */
async function expectSounds(page: Page, ...expected: Sound[]) {
  const notes = await page.evaluate(() =>
    (window as unknown as { notes: number[] }).notes.splice(0),
  );

  expect(notes).toEqual(expected.flatMap((sound) => sounds[sound].map(({ pitch }) => pitch)));
}

/** Goes on from an answer, once it has been there for longer than a double tap. */
async function goOn(page: Page, name: "Next" | "See the result") {
  await page.waitForTimeout(400);
  await button(page, name).click();
}

async function startGame(page: Page) {
  await page.goto("./");
  await button(page, "Play").click();
}

/** Starts a game whose first capital is the one of this country. */
async function startGameWith(page: Page, code: string, play: string, area: Area = "europe") {
  const picks = Array.from({ length: 1000 }, (_, index) => index / 1000);
  const pick = picks.find(
    (value) =>
      newGame(area, 1, "normal", DEFAULT_DISTANCES, () => value).questions[0]?.code === code,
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
      // The map may show the place in another turn round the world.
      x: (((((longitude - west) % 360) + 360) % 360) / (east - west)) * width,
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

// The only browser test that CI runs.
test("the map loads and a round can be played", { tag: "@smoke" }, async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();
  await button(page, "Play").click();

  const { capital } = await asked(page);

  await tap(page, capital);
  await expect(pin(page)).toBeVisible();
  await expect(button(page, "Confirm")).toBeEnabled();
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText(`Right! ${capital.name.en}`);
  await goOn(page, "Next");
  await expect(page.getByText("Capital 2 of 10")).toBeVisible();
});

test("a player who finds every capital wins", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();
  await expectSounds(page);
  await button(page, "Play").click();
  await expectSounds(page, "launch");

  for (let question = 1; question <= 10; question += 1) {
    await expect(page.getByText(`Capital ${question} of 10`)).toBeVisible();
    await expect(button(page, "Confirm")).toBeDisabled();

    const { code, name, capital } = await asked(page);

    await tap(page, capital);
    await button(page, "Confirm").click();

    const answer = page.getByRole("status");

    await expectSounds(page, "pin", question < 10 ? "right" : "won");
    await expect(answer).toContainText(`Right! ${capital.name.en}, ${name.en}`);
    await expect(answer).toContainText(exceptions[code]?.note.en ?? "Your pin is");
    await expect(page.getByText("1,500 km left")).toBeVisible();
    await goOn(page, question < 10 ? "Next" : "See the result");
  }

  await expect(page.getByRole("heading", { name: "You won!" })).toBeVisible();
  await expect(page.getByText("10 of 10 capitals right")).toBeVisible();

  // With nothing to review, the last line is right over the button.
  const line = (await page.getByText("1,500 km left").boundingBox())!;
  const again = (await button(page, "Play again").boundingBox())!;

  expect(again.y - line.y - line.height).toBeGreaterThanOrEqual(12);
  await button(page, "Play again").click();
  await expect(button(page, "Play")).toBeVisible();
});

test("a player who runs out of kilometres loses and sees what to review", async ({ page }) => {
  await startGame(page);

  const { capital, name } = await asked(page);
  const [iceland, cyprus] = ["IS", "CY"].map((code) =>
    europe.find((country) => country.code === code)!,
  );

  // The pin moves from the capital to the other side of the map before it is confirmed.
  await tap(page, capital);
  await tapEdge(page, capital.longitude < 10 ? "right" : "left");
  await expect(pin(page)).toHaveCount(1);
  await button(page, "Confirm").click();

  await expect(page.getByRole("status")).toContainText(`Missed. ${capital.name.en}`);
  await expectInMap(page, ".map-pin");
  await expectInMap(page, ".map-capital");

  await expectSounds(
    page,
    "launch",
    "pin",
    "pin",
    (await button(page, "Next").isVisible()) ? "wrong" : "lost",
  );

  while (await button(page, "Next").isVisible()) {
    await goOn(page, "Next");
    // The game can also ask for the one that is tapped to miss.
    await tap(page, ((await asked(page)) === iceland ? cyprus : iceland)!.capital);
    await expectSounds(page, "pin");
    await button(page, "Confirm").click();
    await expectSounds(page, (await button(page, "Next").isVisible()) ? "wrong" : "lost");
  }

  await expect(page.getByText("0 km left", { exact: true })).toBeVisible();
  await goOn(page, "See the result");
  await expect(page.getByRole("heading", { name: "Out of kilometres" })).toBeFocused();

  await expect(page.getByRole("listitem").first()).toContainText(`${capital.name.en}, ${name.en}`);
});

test("a whole game of Oceania can be played with the keyboard alone", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();

  const europeOption = page.getByRole("radio", { name: "Europe" });

  while (!(await europeOption.evaluate((element) => element.matches(":focus")))) {
    await page.keyboard.press("Tab");
  }

  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Oceania" })).toBeChecked();

  while (!(await button(page, "Play").evaluate((element) => element.matches(":focus")))) {
    await page.keyboard.press("Tab");
  }

  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Map: Oceania" })).toBeFocused();

  // The pin stays at the centre while the map moves under it.
  await page.keyboard.press("+");
  await expect(pin(page)).toBeVisible();

  const bounds = await page.locator(".map[data-bounds]").getAttribute("data-bounds");
  const place = await pin(page).boundingBox();

  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".map[data-bounds]")).not.toHaveAttribute("data-bounds", bounds!);
  expect(await pin(page).boundingBox()).toEqual(place);
  expect(oceania).toContain(await asked(page));

  await expectSounds(page, "launch");

  // Holding the key does not skip the answer.
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");

  // Playwright reads no description from an `output`, so this follows it by hand.
  const answer = await page.locator(".panel .action").getAttribute("aria-describedby");

  await expect(page.locator(`#${answer}`)).toHaveText(/^(Right!|Missed\.) .+/);

  for (let question = 1; question < 10; question += 1) {
    await expect(page.getByRole("button", { name: /Next|See the result/ })).toBeFocused();

    if (!(await button(page, "Next").isVisible())) break;

    await page.keyboard.press("Enter");
    await expect(page.getByRole("region", { name: "Map: Oceania" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
  }

  await page.keyboard.press("Enter");

  const result = page.getByRole("heading", { level: 2 });

  await expect(result).toBeFocused();
  await expect(result).toHaveCSS("outline-style", "solid");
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

test("a guess in Fiji from beyond the 180th meridian goes the short way", async ({ page }) => {
  await page.goto("./");
  await page.getByText("Oceania").click();
  await startGameWith(page, "FJ", "Play", "oceania");
  await expect(page.getByText("3,000 km left")).toBeVisible();
  await tap(page, { latitude: -18, longitude: -176 });
  await button(page, "Confirm").click();

  await expect(page.getByRole("status")).toContainText(/Your pin is [56]\d\d km from Suva/);
  await expectInMap(page, ".map-pin");
  await expectInMap(page, ".map-capital");

  const from = (await page.locator(".map-capital").boundingBox())!;
  const to = (await pin(page).boundingBox())!;

  // The pin is at the right of the capital, and not on the other side of the world.
  expect(to.x).toBeGreaterThan(from.x);
  expect(to.x - from.x).toBeLessThan(page.viewportSize()!.width);
});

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

  expect(europe.map(({ capital, name }) => `Where is ${capital.name.en}?${name.en}`)).toContain(
    question,
  );

  await button(page, "Leave").click();
  await button(page, "Keep playing").click();
  await expect(page.getByText("Capital 1 of 45")).toBeVisible();
  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await expect(page.getByRole("form", { name: "New game" })).toBeFocused();
});

test("a double tap on Confirm does not skip the answer", async ({ page }) => {
  await startGame(page);
  await tapEdge(page, "left");
  await button(page, "Confirm").dblclick();

  await expect(page.getByRole("status")).toContainText("Your pin is");
});

test("the player mutes the game, and it stays muted", async ({ page }) => {
  const sound = page.getByRole("button", { name: "Sound" });

  await startGame(page);
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await sound.press("Enter");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expectSounds(page, "launch");
  await tapEdge(page, "left");
  await expect(pin(page)).toBeVisible();
  await expectSounds(page);

  await page.reload();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await button(page, "Play").click();
  await tapEdge(page, "left");
  await expectSounds(page, "launch", "pin");
});

test("the game works where the browser plays and keeps nothing", async ({ page }) => {
  const errors: Error[] = [];

  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("Forbidden");
      },
    });
  });
  await page.goto("./");
  await button(page, "How to play").click();
  await page.getByText("250 km", { exact: true }).click();
  await button(page, "Close").click();
  await button(page, "Play").click();
  await tapEdge(page, "left");
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText("You lose 250 km");
  await button(page, "Sound").click();
  await expect(button(page, "Sound")).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});
