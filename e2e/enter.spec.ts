import { expect, test, type Page } from "@playwright/test";

const enter = (page: Page, name = "Enter") => page.getByRole("button", { name, exact: true });
const play = (page: Page) => page.getByRole("button", { name: "Play", exact: true });

const sizes = [
  { width: 1280, height: 720 },
  { width: 320, height: 568 },
  { width: 568, height: 320 },
];

for (const { locale, name, card, key } of [
  { locale: "en-GB", name: "Enter", card: "New game", key: "Enter" },
  { locale: "es-ES", name: "Entrar", card: "Partida nueva", key: "Space" },
]) {
  test.describe(`in ${locale}`, { tag: "@enter" }, () => {
    test.use({ locale });

    test(`"${name}" is in view and works with ${key} alone`, async ({ page }) => {
      await page.goto("./");
      await expect(enter(page, name)).toBeFocused();

      for (const size of sizes) {
        await page.setViewportSize(size);
        await expect(enter(page, name)).toBeInViewport({ ratio: 1 });
      }

      await page.keyboard.press(key);
      await expect(page.getByRole("form", { name: card })).toBeFocused();
      await expect(page.locator(".start-card:focus-visible")).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("radio", { checked: true }).first()).toBeFocused();
    });
  });
}

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test.describe(`with ${reducedMotion} for motion`, { tag: "@enter" }, () => {
    test.use({ contextOptions: { reducedMotion } });

    test("a double tap on Enter opens the start and presses nothing under it", async ({
      page,
      isMobile,
    }) => {
      await page.goto("./");
      await expect(page.locator(".title")).toBeHidden();

      if (isMobile) {
        const { x, y, width, height } = (await enter(page).boundingBox())!;
        const centre = [x + width / 2, y + height / 2] as const;

        await page.touchscreen.tap(...centre);
        await page.touchscreen.tap(...centre);
      } else {
        await enter(page).dblclick();
      }

      await expect(page.locator(".title")).toBeVisible();
      await expect(enter(page)).toHaveCount(0);
      await expect(play(page)).toBeVisible();
      await expect(page.getByRole("radio", { name: "Europe" })).toBeChecked();
      await expect(page.getByRole("radio", { name: "Normal" })).toBeChecked();
      await expect(page.getByRole("form", { name: "New game" })).toBeFocused();
      // The ring is for the keyboard.
      await expect(page.locator(".start-card:focus-visible")).toHaveCount(0);
    });
  });
}

test("a muted game opens by itself", { tag: "@enter" }, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cities-quiz-sound", "off"));
  await page.goto("./");
  await expect(play(page)).toBeVisible();
  await expect(enter(page)).toHaveCount(0);
});

test("a map that fails says so, with no button to enter", { tag: "@enter" }, async ({ page }) => {
  await page.route("**/borders*", (route) => route.abort());
  await page.goto("./");
  await expect(page.locator(".loader")).toHaveCount(0);
  await expect(page.getByRole("alert")).toBeInViewport();
});
