import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const guide = (page: Page) => page.getByRole("dialog", { name: "How to play" });

/** Taps the map at its left edge, in the Atlantic: far from every capital. */
async function tapFar(page: Page) {
  const { height } = page.viewportSize()!;

  await page.locator(".map canvas").click({ position: { x: 2, y: height * 0.6 } });
}

test("a player looks up how to play in a game, and finds the pin where it was", async ({
  page,
}) => {
  await page.goto("./");
  await button(page, "How to play").click();
  await expect(guide(page)).toContainText("The first 50 km are free");
  await button(page, "Close").click();
  await button(page, "Play").click();

  await tapFar(page);

  const place = await page.locator(".map-pin").boundingBox();

  await button(page, "How to play").click();
  await guide(page).getByText("100 km", { exact: true }).click();
  await guide(page).getByText("No limit", { exact: true }).click();
  await expect(guide(page)).toContainText("This game keeps its distances");
  await expect(guide(page)).toContainText("The first 100 km are free");
  await expect(guide(page)).toContainText("Green: right, 50 km or less");
  await page.keyboard.press("Escape");

  await expect(button(page, "How to play")).toBeFocused();
  expect(await page.locator(".map-pin").boundingBox()).toEqual(place);

  // This game still takes 500 km at most.
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText("You lose 500 km");
});

test("the chosen distances rule the next game, last after a reload and can go back", async ({
  page,
}) => {
  await page.goto("./");
  await button(page, "How to play").press("Enter");

  // With the keyboard alone, from the first choice to the last one.
  await guide(page).getByRole("radio", { name: "50 km", exact: true }).press("ArrowRight");
  await guide(page).getByRole("radio", { name: "500 km", exact: true }).press("ArrowLeft");
  await expect(guide(page).getByRole("radio", { name: "100 km", exact: true })).toBeChecked();
  await expect(guide(page).getByRole("radio", { name: "250 km", exact: true })).toBeChecked();
  await page.keyboard.press("Escape");
  await page.reload();

  const rules = page.getByRole("form", { name: "New game" });

  await expect(rules).toContainText("The first 100 km are free. Beyond them you lose up to 250 km");
  await button(page, "Play").click();
  await tapFar(page);
  await button(page, "Confirm").click();
  await expect(page.getByRole("status")).toContainText("You lose 250 km");

  await button(page, "Leave").click();
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await button(page, "How to play").click();
  await button(page, "Go back to 50 and 500 km").click();
  await button(page, "Close").click();
  await expect(rules).toContainText("The first 50 km are free. Beyond them you lose up to 500 km");
});

test("on a narrow phone, in Spanish, the whole guide can be read and the numbers fit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("./");
  await button(page, "Español").click();
  await page.getByText("Las 45").click();
  await button(page, "Jugar").click();

  for (const text of ["Capital 1 de 45", "Te quedan 6750 km"]) {
    const { height } = (await page.getByText(text, { exact: true }).boundingBox())!;

    expect(height).toBeLessThan(24);
  }

  await button(page, "Cómo se juega").click();

  const dialog = page.getByRole("dialog", { name: "Cómo se juega" });

  expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  await expect(dialog.locator(".guide-colors li")).toHaveText([
    "Verde: acierto, 50 km o menos",
    "Amarillo: fallo por menos de 400 km",
    "Naranja: fallo por menos de 1000 km",
    "Rojo: fallo por 1000 km o más",
  ]);

  await button(page, "Volver a 50 y 500 km").scrollIntoViewIfNeeded();
  await expect(button(page, "Volver a 50 y 500 km")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Cerrar")).toBeInViewport({ ratio: 1 });
});
