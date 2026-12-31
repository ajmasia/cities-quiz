import { expect, test, type Page } from "@playwright/test";

import { countries, countriesOf, type Country } from "../src/data/countries";
import { dayOf, type Memory } from "../src/game/progress";
import { languageNames, messages } from "../src/i18n/messages";
import { button, expectNoJumpFromFar, tap } from "./page";

const KEY = "cities-quiz-progress";
const START = new Date(2026, 11, 31, 12);
const TODAY = dayOf(START);

const panel = (page: Page) => page.getByRole("dialog", { name: "Your progress" });
const card = (page: Page) => page.getByRole("form", { name: "New game" });
const row = (page: Page, area: string) => panel(page).getByRole("row", { name: area });

/** Noon of a day, counted from the first one. */
const setDay = (page: Page, day: number) =>
  page.clock.setFixedTime(new Date(2026, 11, 31 + day, 12));

const memory = (due: number, more: Partial<Memory> = {}): Memory => ({
  steps: 1,
  forward: TODAY - 10,
  due: TODAY + due,
  isLearned: false,
  ...more,
});

const saved = (page: Page): Promise<Record<string, Memory>> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").capitals ?? {}, KEY);

/** Opens the start with this progress. */
async function openWith(page: Page, capitals: Record<string, Memory> = {}) {
  await setDay(page, 0);
  await page.goto("./");
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [KEY, JSON.stringify({ version: 1, capitals })],
  );
  await page.reload();
  await expect(button(page, "Your progress")).toBeVisible();
}

/** The country whose capital Locate or Review asks. */
async function asked(page: Page): Promise<Country> {
  const question = await page.getByRole("heading", { level: 1 }).textContent();

  return countries.find(({ capital }) => question === `Where is ${capital.name.en}?`)!;
}

/** Places the pin on the capital, or in the Atlantic, far from every one. */
async function place(page: Page, isRight: boolean) {
  const country = await asked(page);

  await tap(page, isRight ? country.capital : { latitude: 45, longitude: -20 });
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText(isRight ? "Right!" : "Missed.");

  return country;
}

/** Goes on from an answer, once it has been there for longer than a double tap. */
async function goOn(page: Page) {
  await page.waitForTimeout(400);
  await page.locator(".panel output + .action").click();
}

async function leave(page: Page) {
  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
}

const choose = (page: Page, option: string) =>
  page.locator(".start-card label").getByText(option, { exact: true }).click();

test("the answers of a game left halfway are saved, and Review asks them when they are due", async ({
  page,
}) => {
  await openWith(page);
  await button(page, "Play").click();

  const right = await place(page, true);

  // It is saved before the player goes on.
  expect(await saved(page)).toEqual({ [right.code]: memory(1, { forward: TODAY }) });
  await goOn(page);

  const missed = await place(page, false);

  expect((await saved(page))[missed.code]).toMatchObject({ steps: 0, due: TODAY + 1 });
  await button(page, "Leave").click();
  await expect(page.getByRole("dialog")).toContainText("The answers you have given still count.");
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await choose(page, "Reverse");
  await button(page, "Play").click();
  await expect(page.locator(".choices button")).toHaveCount(4);
  await page.waitForTimeout(400);
  await page.locator(".choices button").first().click();
  await expect(page.getByRole("status")).toContainText(/Right!|Missed\./);

  const played = await saved(page);
  const answered = await page.getByRole("status").textContent();
  const reversed = countries.find(({ capital, name }) =>
    answered!.includes(` ${capital.name.en}, ${name.en}`),
  )!;

  // It can be one of the two before, and any answer brings it back the next day.
  expect(played[reversed.code]).toMatchObject({ due: TODAY + 1 });
  await page.reload();
  expect(await saved(page)).toEqual(played);

  await choose(page, "Review");
  await expect(card(page)).toContainText("Nothing is due today");
  await expect(card(page)).toContainText("comes back tomorrow");
  await expect(card(page).getByRole("button", { name: "Review" })).toBeDisabled();

  await setDay(page, 1);
  await page.reload();
  await choose(page, "Review");

  const total = Object.keys(played).length;

  await expect(card(page)).toContainText(`${total} capitals are due today`);
  await card(page).getByRole("button", { name: "Review" }).click();

  for (let question = 1; question <= total; question += 1) {
    await expect(page.getByText(`Capital ${question} of ${total}`)).toBeVisible();
    await expect(page.locator(".question")).not.toContainText("km left");

    const { code } = await place(page, question > 1);

    expect(Object.keys(played)).toContain(code);
    await expect(page.getByRole("status")).not.toContainText("You lose");
    await goOn(page);
  }

  await expect(page.getByText(`${total - 1} of ${total} capitals right`)).toBeVisible();
  await expect(page.locator(".result-card")).not.toContainText("km left");
  await button(page, "Play again").click();
  await expect(card(page)).toContainText("Nothing is due today");
});

test("a review asks the ten most overdue of its area, and seven right win", async ({ page }) => {
  const europe = countriesOf("europe").slice(0, 12);
  const capitals = Object.fromEntries(europe.map(({ code }, index) => [code, memory(-index)]));

  await openWith(page, { ...capitals, JP: memory(-90), ZZ: memory(-99) });
  await choose(page, "Review");
  await expect(card(page)).toContainText("12 capitals are due today. You get the 10 most overdue");
  await card(page).getByRole("button", { name: "Review" }).click();

  const expected = europe.toReversed().slice(0, 10);

  for (const [index, country] of expected.entries()) {
    await expect(page.getByText(`Capital ${index + 1} of 10`)).toBeVisible();
    expect((await place(page, index > 2)).code).toBe(country.code);
    await goOn(page);
  }

  await expect(page.getByRole("heading", { name: "You won!" })).toBeFocused();
  await expect(page.getByText("7 of 10 capitals right")).toBeVisible();
});

test("a whole review is started and played with the keyboard alone", async ({ page }) => {
  await openWith(page, { FR: memory(0), ES: memory(-1), JP: memory(0) });
  await page.getByRole("radio", { name: "Locate" }).focus();

  for (let times = 0; times < 3; times += 1) await page.keyboard.press("ArrowRight");

  await expect(page.getByRole("radio", { name: "Review" })).toBeChecked();
  await expect(card(page).getByRole("status")).toContainText("2 capitals are due today");

  // The area, How to play and Review.
  for (let times = 0; times < 3; times += 1) await page.keyboard.press("Tab");

  await expect(card(page).getByRole("button", { name: "Review" })).toBeFocused();
  await page.keyboard.press("Enter");

  for (const code of ["ES", "FR"]) {
    await expect(page.getByRole("region", { name: "Map: Europe" })).toBeFocused();
    expect((await asked(page)).code).toBe(code);
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".map-pin")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText(/Right!|Missed\./);
    await expect(page.getByRole("button", { name: /Next|See the result/ })).toBeFocused();
    await page.keyboard.press("Enter");
  }

  await expect(page.getByRole("heading", { level: 2 })).toBeFocused();
  await expect(page.getByText(/^\d of 2 capitals right$/)).toBeVisible();
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(button(page, "Play again")).toBeFocused({ timeout: 100 });
  }).toPass();
  await page.keyboard.press("Enter");
  await expect(card(page)).toBeFocused();
  await expect(card(page)).toContainText("Nothing is due today");
});

test("a start left in view past midnight knows the new day", async ({ page }) => {
  await openWith(page, { FR: memory(1) });
  await setDay(page, 1);
  await choose(page, "Review");
  await expect(card(page).getByRole("status")).toContainText("One capital is due today");
  await expect(card(page).getByRole("button", { name: "Review" })).toBeEnabled();
});

test("what there is to review takes two lines at most on a phone", async ({ page, isMobile }) => {
  test.skip(isMobile, "the size is set here");
  await page.setViewportSize({ width: 375, height: 553 });

  const all = Object.fromEntries(countries.map(({ code }) => [code, memory(0)]));
  // Wednesday, 20 January: one of the longest days to write.
  const later = { FR: memory(20, { steps: 5 }) };

  for (const capitals of [all, { FR: memory(0) }, later, {}]) {
    await openWith(page, capitals);

    for (const language of ["en", "es"] as const) {
      const text = messages[language];

      await button(page, languageNames[language]).click();
      await choose(page, text.review);
      await choose(page, text.areas.world);

      const hint = page.locator(".start-card output");
      const lines = await hint.evaluate(
        (element) => element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight),
      );

      expect(Math.round(lines), (await hint.textContent())!).toBeLessThanOrEqual(2);
    }
  }
});

test("the panel tells what is learned and due, and deletes it with the keyboard alone", async ({
  page,
}) => {
  await openWith(page, {
    FR: memory(5, { steps: 3, isLearned: true }),
    ES: memory(-2, { steps: 4, isLearned: true }),
    JP: memory(0),
    ZZ: memory(0, { isLearned: true }),
  });
  await button(page, "Sound").click();
  await button(page, "How to play").click();
  await page.getByText("100 km", { exact: true }).click();
  await page.keyboard.press("Escape");

  await button(page, "Your progress").press("Enter");
  await expect(row(page, "Europe")).toHaveText("Europe2 of 451");
  await expect(row(page, "Asia")).toHaveText("Asia0 of 471");
  await expect(row(page, "Africa")).toHaveText("Africa0 of 540");
  await expect(row(page, "The whole world")).toHaveText("The whole world2 of 1952");
  await expect(panel(page)).not.toContainText("not saving");

  // The first answer keeps everything.
  await button(page, "Delete my progress").press("Enter");
  await expect(button(page, "Keep it")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(row(page, "Europe")).toContainText("2 of 45");
  await expect(button(page, "Delete my progress")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(button(page, "Delete it")).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(row(page, "The whole world")).toHaveText("The whole world0 of 1950");
  await expect(panel(page).getByRole("heading")).toBeFocused();
  await expect(button(page, "Delete my progress")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(button(page, "Your progress")).toBeFocused();

  await page.reload();
  expect(await saved(page)).toEqual({});
  await expect(button(page, "Sound")).toHaveAttribute("aria-pressed", "false");
  await expect(card(page)).toContainText("The first 100 km are free");
  await choose(page, "Review");
  await expect(card(page)).toContainText("You have not played here yet");
});

test("a browser that saves nothing plays every way, and says so", async ({ page }) => {
  const errors: Error[] = [];

  page.on("pageerror", (error) => errors.push(error));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Full");
    };
  });
  await setDay(page, 0);
  await page.goto("./");
  await button(page, "Play").click();
  await place(page, true);
  await button(page, "Leave").click();
  await expect(page.getByRole("dialog")).toContainText("You will lose it.");
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await choose(page, "Reverse");
  await button(page, "Play").click();
  await expect(page.locator(".choices button")).toHaveCount(4);
  await page.waitForTimeout(400);
  await page.locator(".choices button").first().click();
  await expect(page.getByRole("status")).toContainText(/Right!|Missed\./);
  await leave(page);

  await button(page, "Your progress").click();
  await expect(panel(page)).toContainText("This browser is not saving your progress");
  await button(page, "Close").click();
  await choose(page, "Review");
  await expect(card(page)).toContainText("This browser is not saving your progress");

  // A page left open until the next day can still review.
  await setDay(page, 1);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await card(page).getByRole("button", { name: "Review" }).click();
  await place(page, true);

  await leave(page);
  await choose(page, "Explore");
  await card(page).getByRole("button", { name: "Explore" }).click();
  await expect(page.getByRole("heading", { name: "Explore: Europe" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("two tabs keep the answers of each other", async ({ page, context }) => {
  await openWith(page);

  const other = await context.newPage();

  await setDay(other, 0);
  await other.goto("./");
  await button(page, "Play").click();
  await button(other, "Play").click();

  const codes = [(await place(page, true)).code, (await place(other, false)).code];

  expect(Object.keys(await saved(page)).toSorted()).toEqual([...new Set(codes)].toSorted());
  await leave(page);
  await button(page, "Your progress").click();
  await expect(button(page, "Delete my progress")).toBeVisible();
});

for (const size of [
  { width: 1280, height: 720 },
  { width: 375, height: 553 },
  { width: 412, height: 839 },
  { width: 667, height: 375 },
  { width: 740, height: 360 },
]) {
  test(`the progress is in view at ${size.width}x${size.height}`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the size is set here");
    await page.setViewportSize(size);
    await openWith(page, { FR: memory(0) });

    for (const language of ["en", "es"] as const) {
      const text = messages[language];

      await button(page, languageNames[language]).click();
      await button(page, text.yourProgress).click();

      const dialog = page.getByRole("dialog", { name: text.yourProgress });
      const world = dialog.getByRole("row", { name: text.areas.world });

      await expect(dialog).toBeInViewport({ ratio: 1 });
      await expect(world).toBeInViewport({ ratio: 1 });
      expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);

      const last = button(page, text.deleteProgress);

      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 1 });
      await last.click();

      for (const name of [text.keepProgress, text.deleteNow]) {
        await expect(button(page, name)).toBeInViewport({ ratio: 1 });
      }

      await button(page, text.keepProgress).click();
      await button(page, text.close).click();
    }
  });
}

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("Review goes from the answer about Russia to the next question with no jump", async ({
    page,
    isMobile,
  }) => {
    await page.clock.install();
    await page.addInitScript((key) => {
      const dueSince = (due: number) => ({ steps: 1, forward: 1, due, isLearned: false });
      const capitals = { RU: dueSince(1), BY: dueSince(2) };

      localStorage.setItem(key, JSON.stringify({ version: 1, capitals }));
    }, KEY);
    await page.goto("./");
    await choose(page, "Review");
    await card(page).getByRole("button", { name: "Review" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Where is Moscow?");
    await expectNoJumpFromFar(page, isMobile);
  });
});
