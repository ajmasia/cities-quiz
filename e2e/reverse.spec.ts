import { expect, test, type Page } from "@playwright/test";

import { AREAS, countries, countriesOf, type Area, type Country } from "../src/data/countries";
import { exceptions } from "../src/data/exceptions";
import { newReverse } from "../src/game/reverse";
import type { Language } from "../src/i18n/language";
import { languageNames, messages } from "../src/i18n/messages";
import { boundsOf, button, expectNoJump, placer, tap } from "./page";

const choices = (page: Page) => page.locator(".choices button");
const answer = (page: Page) => page.getByRole("status");

/** Opens the start with Reverse, an area and easy chosen. */
async function prepare(page: Page, area: Area = "europe", language: Language = "en") {
  const text = messages[language];

  await page.goto("./");
  await button(page, languageNames[language]).click();
  await page.getByText(text.reverse, { exact: true }).click();
  await page.getByText(text.areas[area], { exact: true }).click();
  await page.getByText(text.easy, { exact: true }).click();
}

/** Starts a game whose first capital is the one of this country. */
async function startWith(page: Page, code: string, area: Area, language: Language = "en") {
  // The page makes the same numbers from the same seed.
  const randomFrom = (seed: number) => () => (seed = (seed * 48_271) % 2_147_483_647) / 2 ** 31;
  let pick = 1;

  while (newReverse(area, 1, "easy", randomFrom(pick)).questions[0]?.country.code !== code) {
    pick += 7919;
  }

  await prepare(page, area, language);

  // Only the shuffle takes them: the map needs real ones to work.
  await button(page, messages[language].play).evaluate((element: HTMLElement, from) => {
    const { random } = Math;
    let seed = from;

    Math.random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2 ** 31;
    element.click();
    Math.random = random;
  }, pick);
}

/** The country whose capital is marked. Easy names it. */
async function asked(page: Page, language: Language = "en"): Promise<Country> {
  const name = await page.locator("h1 small").textContent();

  return countries.find((country) => country.name[language] === name)!;
}

/** Chooses the right capital, or a wrong one, once what is on screen takes a tap. */
async function choose(page: Page, isRight: boolean, language: Language = "en") {
  const country = await asked(page, language);
  const name = country.capital.name[language];
  const names = await choices(page).locator("span").allTextContents();

  await page.waitForTimeout(400);
  await choices(page)
    .nth(names.findIndex((candidate) => (candidate === name) === isRight))
    .click();

  return country;
}

async function goOn(page: Page) {
  await page.waitForTimeout(400);
  await page.locator(".panel output + .action").click();
}

/** Finds where the page marks each place: a wide window shows the world more than once. */
async function markPlacer(page: Page) {
  const pointOf = await placer(page);
  const { west, east } = await boundsOf(page);
  const { width } = page.viewportSize()!;
  const world = (360 / (east - west)) * width;

  return (place: Country["capital"]) => {
    const { x, y } = pointOf(place);

    return { x: x - world * Math.round((x - width / 2) / world), y };
  };
}

/** Checks that the point and the four choices are in view, with nothing over them. */
async function expectAllInView(page: Page, country: Country) {
  await expect(async () => {
    const { x, y } = (await markPlacer(page))(country.capital);
    const point = (await page.locator(".map-asked").boundingBox())!;
    const bar = (await page.locator(".question").boundingBox())!;
    const panel = (await page.locator(".panel").boundingBox())!;

    // It is on the capital, and no panel or button touches it.
    expect(Math.abs(point.x + point.width / 2 - x), country.code).toBeLessThan(2);
    expect(Math.abs(point.y + point.height / 2 - y), country.code).toBeLessThan(2);
    expect(point.x, country.code).toBeGreaterThanOrEqual(0);
    expect(point.x + point.width, country.code).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(point.y, country.code).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(point.y + point.height, country.code).toBeLessThanOrEqual(panel.y);

    for (const zoom of await page.locator(".map-zoom button").all()) {
      const box = (await zoom.boundingBox())!;

      expect(Math.hypot(box.x + 22 - x, box.y + 22 - y), country.code).toBeGreaterThan(22 + 9);
    }
  }).toPass();

  await expect(choices(page)).toHaveCount(4);

  for (const choice of await choices(page).all()) {
    await expect(choice).toBeInViewport({ ratio: 1 });
    expect(await choice.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  }
}

test("a game of the whole world is won by touch with seven right, and shows what to review", async ({
  page,
}) => {
  await prepare(page, "world");
  await button(page, "Play").click();

  const missed: Country[] = [];

  for (let question = 1; question <= 10; question += 1) {
    await expect(page.getByText(`Capital ${question} of 10`)).toBeVisible();
    await boundsOf(page);

    const country = await asked(page);
    const names = await choices(page).locator("span").allTextContents();
    const nearby = countriesOf(country.continent).map(({ capital }) => capital.name.en);

    expect(new Set(names).size).toBe(4);
    expect(nearby).toEqual(expect.arrayContaining(names));

    const isRight = question > 3;

    await choose(page, isRight);
    await expect(answer(page)).toContainText(
      `${isRight ? "Right!" : "Missed."} ${country.capital.name.en}, ${country.name.en}`,
    );
    await expect(answer(page)).toContainText(exceptions[country.code]?.note.en ?? "");
    await expect(choices(page).filter({ hasText: "The right one" })).toContainText(
      country.capital.name.en,
    );
    await expect(choices(page).filter({ hasText: "Your answer" })).toHaveCount(isRight ? 0 : 1);
    await expect(
      page.getByText(`${Math.max(question - 3, 0)} right`, { exact: true }),
    ).toBeVisible();

    if (!isRight) missed.push(country);

    await goOn(page);
  }

  await expect(page.getByRole("heading", { name: "You won!" })).toBeFocused();
  await expect(page.getByText("7 of 10 capitals right")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText(
    missed.map(({ capital, name }) => `${capital.name.en}, ${name.en}`),
  );
  await expect(page.locator(".result-card")).not.toContainText("km");
});

test("a whole game can be played with the keyboard alone", async ({ page }) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();
  await page.getByRole("radio", { name: "Locate" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Reverse" })).toBeChecked();
  await page.keyboard.press("Enter");

  const group = page.getByRole("group", { name: "Which capital is this?" });
  const next = page.locator(".panel output + .action");

  await expect(group).toBeFocused();
  // Normal names no country.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which capital is this?");
  await boundsOf(page);

  // A number belongs to what is open over the game.
  await button(page, "How to play").press("Enter");
  await expect(page.getByRole("dialog", { name: "How to play" })).not.toContainText("km");
  await page.keyboard.press("1");
  await page.keyboard.press("Escape");
  await expect(answer(page)).toBeHidden();

  // Holding a key answers one question, and not the next.
  await page.keyboard.down("2");
  await page.keyboard.down("2");
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.down("2");
  await expect(page.getByText("Capital 2 of 10")).toBeVisible();
  await expect(answer(page)).toBeHidden();
  await page.keyboard.up("2");

  // Tab and Enter choose too, and holding Enter does not skip the answer.
  await expect(group).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(next).toBeFocused();

  // A number does nothing once there is an answer.
  await page.keyboard.press("3");
  await expect(page.getByText("Capital 2 of 10")).toBeVisible();

  for (let question = 3; question <= 10; question += 1) {
    await page.keyboard.press("Enter");
    await expect(page.getByText(`Capital ${question} of 10`)).toBeVisible();
    await page.keyboard.press(String((question % 4) + 1));
    await expect(next).toBeFocused();
  }

  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 2, name: /You won!|Keep practising/ }),
  ).toBeFocused();
});

for (const size of [
  { width: 1280, height: 720 },
  { width: 412, height: 839 },
  { width: 375, height: 553 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
]) {
  test(`the point and the choices are in view at ${size.width}x${size.height}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);

    await prepare(page, "europe", "es");

    for (const area of AREAS) {
      await page.getByText(messages.es.areas[area], { exact: true }).click();
      // The start goes back to normal after each game.
      await page.getByText("Fácil", { exact: true }).click();
      await button(page, "Jugar").click();
      await expectAllInView(page, await asked(page, "es"));

      // The same goes for every capital that the game can mark.
      const pointOf = await markPlacer(page);
      const places = countriesOf(area).map(({ capital }) => ({
        name: capital.name.en,
        ...pointOf(capital),
      }));

      const covered = await page.evaluate(
        (all) => all.filter(({ x, y }) => document.elementFromPoint(x, y)?.tagName !== "CANVAS"),
        places,
      );

      expect(covered, area).toEqual([]);
      await button(page, "Salir").click();
      await page.getByRole("dialog").getByRole("button", { name: "Salir" }).click();
    }
  });

  test(`the longest notes leave the point in view at ${size.width}x${size.height}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);

    for (const [code, area] of [
      ["IL", "asia"],
      ["ZA", "africa"],
      ["NR", "oceania"],
    ] as const) {
      await startWith(page, code, area, "es");
      await boundsOf(page);

      const country = await choose(page, false, "es");

      expect(country.code).toBe(code);
      await expect(answer(page)).toContainText(exceptions[code]!.note.es);
      await expect(answer(page)).toBeInViewport({ ratio: 1 });
      await expectAllInView(page, country);
    }
  });
}

test("a long name to review takes two lines on a phone, and none is cut", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await startWith(page, "VC", "america");
  await boundsOf(page);
  await choose(page, false);
  await goOn(page);

  for (let question = 2; question <= 10; question += 1) {
    await page.keyboard.press("1");
    await goOn(page);
  }

  const list = page.locator(".result-card").getByRole("list");

  await expect(list).toContainText("Kingstown, Saint Vincent and the Grenadines");
  expect(await list.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});

test("the point is still in view when a phone turns with the map closer", async ({ page }) => {
  await startWith(page, "PT", "europe");
  await boundsOf(page);

  for (let times = 0; times < 2; times += 1) await button(page, "Zoom in").click();

  await boundsOf(page);

  const { width, height } = page.viewportSize()!;

  await page.setViewportSize({ width: height, height: Math.min(width, 412) });
  await expectAllInView(page, await asked(page));
});

test("a phone that turns near Samoa, over the 180th meridian, keeps the map closer", async ({
  page,
}) => {
  await startWith(page, "WS", "oceania");
  await boundsOf(page);

  const centreOf = async () => {
    const { x, y, width, height } = (await page.locator(".map-asked").boundingBox())!;

    return [x + width / 2, y + height / 2] as const;
  };

  await page.mouse.dblclick(...(await centreOf()));
  await expect(button(page, "Zoom out")).toBeEnabled();

  // The middle of the map stays at 178 degrees east, with the point at its right, beyond 180.
  const { west, east } = await boundsOf(page);
  const { width, height } = page.viewportSize()!;
  const { longitude } = (await asked(page)).capital;
  const across = ((longitude + 360 - 178) * width) / (east - west);

  await page.mouse.move(...(await centreOf()));
  await page.mouse.down();
  await page.mouse.move(width / 2 + across, height * 0.45, { steps: 5 });
  await page.mouse.up();
  await boundsOf(page);

  await page.setViewportSize({ width: height, height: Math.min(width, 412) });
  await expectAllInView(page, await asked(page));
  await expect(button(page, "Zoom out")).toBeEnabled();
});

test("a tap or Enter on the map answers nothing and places no pin", async ({ page }) => {
  await prepare(page);
  await button(page, "Play").click();
  await tap(page, (await asked(page)).capital);
  await page.getByRole("region", { name: "Map: Europe" }).press("Enter");

  await expect(page.locator(".map-pin")).toHaveCount(0);
  await expect(answer(page)).toBeHidden();
  await expect(choices(page).first()).toBeEnabled();
});

test("a double tap on a choice skips no answer, and one on Next answers nothing", async ({
  page,
}) => {
  await prepare(page);
  await button(page, "Play").click();
  await boundsOf(page);
  await page.waitForTimeout(400);
  await choices(page).first().dblclick();
  await expect(answer(page)).toBeVisible();
  await page.waitForTimeout(400);

  const { x, y, width, height } = (await page.locator(".panel output + .action").boundingBox())!;

  await page.mouse.dblclick(x + width / 2, y + height / 2);
  await expect(page.getByText("Capital 2 of 10")).toBeVisible();
  await expect(answer(page)).toBeHidden();
});

test("nothing of a game reaches the next one, whatever its way", async ({ page }) => {
  const picture = () =>
    page.locator(".map").screenshot({
      style:
        ".question, .panel, .map-zoom { visibility: hidden } canvas { outline: none !important }",
    });

  const leave = async () => {
    await button(page, "Leave").click();
    await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  };

  await page.goto("./");
  await button(page, "Play").click();
  await boundsOf(page);

  const before = await picture();

  // With no reload in between.
  await leave();
  await page.getByText("Reverse", { exact: true }).click();
  await page.getByText("Easy", { exact: true }).click();
  await button(page, "Play").click();
  await boundsOf(page);
  await choose(page, true);
  await expect(page.getByText("1 right", { exact: true })).toBeVisible();
  await leave();

  await page.getByText("Locate", { exact: true }).click();
  await page.getByText("Normal", { exact: true }).click();
  await button(page, "Play").click();
  await expect(button(page, "Confirm")).toBeDisabled();
  await expect(async () => {
    await boundsOf(page);
    expect((await picture()).equals(before)).toBe(true);
  }).toPass();
  await leave();

  await page.getByText("Explore", { exact: true }).click();
  await button(page, "Explore").click();
  await expect(page.locator(".country-card, .map-asked, .choices")).toHaveCount(0);
  await button(page, "Leave").click();

  await page.getByText("Reverse", { exact: true }).click();
  await button(page, "Play").click();
  await expect(page.getByText("Capital 1 of 10")).toBeVisible();
  await expect(page.getByText("0 right", { exact: true })).toBeVisible();
  await expect(page.locator(".choice-marked, .map-pin")).toHaveCount(0);
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("no key answers before the flight shows the point", async ({ page }) => {
    await prepare(page);
    await button(page, "Play").press("Enter");
    await page.keyboard.press("1");
    await expect(page.locator(".map-asked")).toBeVisible();
    await expect(answer(page)).toBeHidden();
    await page.keyboard.press("1");
    await expect(answer(page)).toBeVisible();
  });

  test("the map goes from all of Russia to the next question with no jump", async ({ page }) => {
    await page.clock.install();
    await startWith(page, "RU", "europe");
    await boundsOf(page);
    await choose(page, true);
    await page.waitForTimeout(1500);
    await boundsOf(page);
    await expectNoJump(page, () => page.locator(".panel output + .action").click());
  });
});
