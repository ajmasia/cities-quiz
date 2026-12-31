import { expect, test, type Page } from "@playwright/test";

import { AREAS, countries, countriesOf, type Area } from "../src/data/countries";
import { exceptions } from "../src/data/exceptions";
import { population } from "../src/data/population";
import type { Language } from "../src/i18n/language";
import { languageNames, messages } from "../src/i18n/messages";
import extents from "../src/map/extents.json" with { type: "json" };
import { boundsOf, button, placer, tap } from "./page";

const countryOf = (code: string) => countries.find((country) => country.code === code)!;

const card = (page: Page) => page.locator(".country-card");

async function explore(page: Page, area: Area = "europe", language: Language = "en") {
  const text = messages[language];

  await page.goto("./");
  await button(page, languageNames[language]).click();
  await page.getByText(text.explore, { exact: true }).click();
  await page.getByText(text.areas[area], { exact: true }).click();
  await button(page, text.explore).click();
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
}

/** Chooses a country from the list, and waits for its card. */
async function find(page: Page, code: string, language: Language = "en") {
  const { name } = countryOf(code);

  await button(page, messages[language].findCountry).click();
  await page.getByRole("searchbox").fill(name[language]);
  await page.getByRole("searchbox").press("Enter");
  await expect(card(page).getByRole("heading")).toHaveText(name[language]);
}

/** Checks that no panel covers the country chosen nor its capital, once the map is still. */
async function expectInView(page: Page, code: string) {
  const [west, south, east, north] = extents[code as keyof typeof extents] as [
    number,
    number,
    number,
    number,
  ];

  await expect(async () => {
    const pointOf = await placer(page);
    const start = pointOf({ longitude: west, latitude: north });
    const end = pointOf({ longitude: east, latitude: south });
    const capital = pointOf(countryOf(code).capital);
    const bar = (await page.locator(".explore-bar").boundingBox())!;
    const panel = (await card(page).boundingBox())!;

    expect(start.x, code).toBeGreaterThanOrEqual(0);
    expect(end.x, code).toBeGreaterThanOrEqual(start.x);
    expect(end.x, code).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(start.y, code).toBeGreaterThanOrEqual(bar.y + bar.height);
    expect(end.y, code).toBeLessThanOrEqual(panel.y);
    expect(capital.y, code).toBeGreaterThan(bar.y + bar.height);
    expect(capital.y, code).toBeLessThan(panel.y);

    // The point on the capital is where the map says that the capital is.
    const point = (await page.locator(".map-chosen").boundingBox())!;

    expect(Math.abs(point.x + point.width / 2 - capital.x), code).toBeLessThan(2);
  }).toPass();
}

for (const size of [
  { width: 1280, height: 720 },
  { width: 375, height: 553 },
  { width: 375, height: 667 },
  { width: 412, height: 839 },
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
  { width: 360, height: 640 },
]) {
  test(`every choice of the start is in view at ${size.width}x${size.height}`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);
    await page.goto("./");

    for (const language of ["en", "es"] as const) {
      await button(page, languageNames[language]).click();

      for (const way of ["locate", "explore", "reverse", "review"] as const) {
        await page.getByText(messages[language][way], { exact: true }).click();

        const form = page.locator(".start-card");

        await expect(form.getByRole("radio")).toHaveCount(
          way === "explore" || way === "review" ? 10 : 14,
        );

        for (const control of await form.locator("label, button").all()) {
          await expect(control).toBeInViewport({ ratio: 1 });
          // Nothing is over it.
          await control.click({ trial: true, force: await control.isDisabled() });
          expect(
            await control.evaluate((element) => element.scrollWidth - element.clientWidth),
          ).toBeLessThanOrEqual(0);
        }

        await expect(button(page, messages[language].yourProgress)).toBeInViewport({ ratio: 1 });
        await button(page, messages[language].yourProgress).click({ trial: true });
        // Its name takes one line.
        expect(
          (await button(page, messages[language].yourProgress).boundingBox())!.height,
        ).toBeLessThan(46);
      }
    }
  });
}

test("a tap on a country shows its card, and one on what is not asked does nothing", async ({
  page,
}) => {
  await explore(page, "africa");
  // Chad, away from its capital.
  await tap(page, { latitude: 16, longitude: 18.5 });
  await expect(card(page).getByRole("heading")).toHaveText("Chad");
  await expect(card(page)).toContainText("CapitalN'Djamena");
  await expect(card(page)).toContainText("ContinentAfrica");

  await expect(card(page)).toContainText(
    `Population, 2026 (UN)${population.TD!.toLocaleString("en")}`,
  );

  const flag = card(page).getByRole("img", { name: "Flag: Chad" });

  await expect
    .poll(() => flag.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await expectInView(page, "TD");

  // Western Sahara, and then Saudi Arabia, that is in another area.
  await tap(page, { latitude: 24.5, longitude: -13.5 });
  await tap(page, { latitude: 25, longitude: 42 });
  await expect(card(page).getByRole("heading")).toHaveText("Chad");

  await button(page, "Close").click();
  await expect(card(page)).toBeHidden();
  await expect(page.locator(".map-chosen")).toBeHidden();
});

test("a tap on Kosovo, that is not asked, chooses no neighbour", async ({ page }) => {
  await explore(page);
  await find(page, "ME");
  await expectInView(page, "ME");
  // Its south, near Skopje.
  await tap(page, { latitude: 42.3, longitude: 21.25 });
  await expect(card(page).getByRole("heading")).toHaveText("Montenegro");
  // And a little further on, North Macedonia itself.
  await tap(page, { latitude: 41.5, longitude: 21.5 });
  await expect(card(page).getByRole("heading")).toHaveText("North Macedonia");
});

test("a phone turned before choosing shows the area as large as it fits", async ({ page }) => {
  const upright = { width: 375, height: 667 };
  const onItsSide = { width: 667, height: 375 };

  await page.setViewportSize(onItsSide);
  await explore(page, "world");

  const expected = await boundsOf(page);

  await page.setViewportSize(upright);
  await explore(page, "world");
  await boundsOf(page);
  await page.setViewportSize(onItsSide);

  await expect(async () => {
    const turned = await boundsOf(page);

    expect(turned.north).toBeCloseTo(expected.north, 0);
    expect(turned.south).toBeCloseTo(expected.south, 0);
  }).toPass();
});

for (const [area, codes] of [
  ["europe", ["VA", "MT", "MC"]],
  ["oceania", ["TV", "NR", "PW"]],
  ["america", ["BB", "GD"]],
] as const) {
  test(`the smallest countries of ${area} are chosen by their point`, async ({ page }) => {
    await explore(page, area);

    for (const code of codes) {
      await tap(page, countryOf(code).capital);
      await expect(card(page).getByRole("heading")).toHaveText(countryOf(code).name.en);
      await expectInView(page, code);

      // Back to where the whole area is in view.
      await button(page, "Close").click();

      const zoomOut = button(page, "Zoom out");

      while ((await zoomOut.getAttribute("aria-disabled")) !== "true") {
        await zoomOut.click();
      }
    }
  });
}

test("a country is found with the keyboard alone, with no accents", async ({ page, isMobile }) => {
  await page.goto("./");
  await button(page, "Español").click();
  await page.getByRole("radio", { name: "Localizar" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Todo el mundo" })).toBeChecked();
  await page.keyboard.press("Enter");

  const finder = button(page, "Busca un país o una capital");

  await expect(finder).toBeFocused();
  await page.keyboard.press("Enter");

  // On a phone the search waits, because its keyboard would cover the list.
  if (isMobile) {
    await expect(button(page, "Cerrar")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
  }

  await expect(page.getByRole("listitem")).toHaveCount(195);
  await expect(page.getByRole("listitem").first()).toContainText("Afganistán");

  // What says that nothing is found is under the search, and not under the keyboard of a phone.
  await page.keyboard.type("zzz");

  const search = (await page.getByRole("searchbox").boundingBox())!;
  const message = (await page.getByText("Aquí no hay ningún país").boundingBox())!;

  expect(message.y - search.y - search.height).toBeLessThan(40);
  await page.getByRole("searchbox").fill("");
  await page.keyboard.type("BOGOTA");
  await expect(page.getByRole("listitem")).toHaveText(["ColombiaBogotá"]);
  await page.keyboard.press("Enter");
  await expect(card(page).getByRole("heading")).toHaveText("Colombia");
  await expect(finder).toBeFocused();

  // The arrows go through what is found, and the list starts whole again.
  await page.keyboard.press("Enter");
  await page.getByRole("searchbox").focus();
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.keyboard.type("guinea");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(card(page).getByRole("heading")).toHaveText("Guinea Ecuatorial");
  await expect(finder).toBeFocused();
});

for (const [area, codes] of [
  // The widest, the tallest, a tiny one, the ones over the 180th meridian and the longest notes.
  ["world", ["RU", "CL", "VA", "FJ", "KI", "IL"]],
  ["europe", ["RU", "NO", "ME"]],
  ["oceania", ["NZ", "KI", "NR"]],
] as const) {
  test(`the card covers no country of ${area}, and shows its note`, async ({ page }) => {
    await explore(page, area, "es");

    for (const code of codes) {
      await find(page, code, "es");

      if (exceptions[code]) await expect(card(page)).toContainText(exceptions[code].note.es);

      await expect(card(page)).toBeInViewport({ ratio: 1 });
      await expectInView(page, code);
    }

    // The phone turns.
    const { width, height } = page.viewportSize()!;

    await page.setViewportSize({ width: height, height: Math.min(width, 412) });
    await expectInView(page, codes.at(-1)!);
  });
}

test("every area can be explored, and nothing is left in the next game", async ({ page }) => {
  const picture = () =>
    page.locator(".map").screenshot({
      style:
        ".question, .panel, .map-zoom { visibility: hidden } canvas { outline: none !important }",
    });

  await page.goto("./");
  await button(page, "Play").click();
  await boundsOf(page);

  const before = await picture();

  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await page.getByText("Explore", { exact: true }).click();

  for (const area of AREAS) {
    await page.getByText(messages.en.areas[area], { exact: true }).click();
    await button(page, "Explore").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      `Explore: ${messages.en.areas[area]}`,
    );
    await expect(card(page)).toBeHidden();
    await find(page, countriesOf(area).at(-1)!.code);
    // It leaves without asking.
    await button(page, "Leave").click();
    await expect(page.getByRole("form", { name: "New game" })).toBeFocused();
  }

  await page.getByText("Locate", { exact: true }).click();
  await page.getByText("Europe", { exact: true }).click();
  await button(page, "Play").click();
  await expect(async () => {
    await boundsOf(page);
    expect((await picture()).equals(before)).toBe(true);
  }).toPass();
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a country chosen during the flight is in view when it lands", async ({ page }) => {
    await page.goto("./");
    await page.getByText("Explore", { exact: true }).click();
    await button(page, "Explore").press("Enter");
    await find(page, "MT");
    await expectInView(page, "MT");

    // And the globe comes back when the player leaves.
    await button(page, "Leave").click();
    await expect(page.locator(".map[data-bounds]")).not.toBeAttached();
    await expect(page.locator(".map-chosen")).toBeHidden();
    await expect(page.getByRole("form", { name: "New game" })).toBeFocused();
  });
});
