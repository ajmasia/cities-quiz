import { expect, test, type Page } from "@playwright/test";

import { button } from "./page";

/** Gives the focus to everything that takes it in a panel, and names what has a ring that is cut. */
const cutRings = (page: Page, panel: string) =>
  page
    .locator(panel)
    .locator("visible=true")
    .first()
    .evaluate((root) => {
      const cut: string[] = [];
      const all = [...root.querySelectorAll<HTMLElement>("button, input, a, [tabindex='0']")];

      // Down and up: what is reached from below comes in at the top.
      for (const element of [...all, ...all.toReversed()]) {
        // The question that a game asks before leaving is there, closed.
        if (!element.checkVisibility()) continue;

        element.focus();

        // The ring of a choice goes around its text.
        const isHidden = getComputedStyle(element).opacity === "0";
        const ringed = isHidden ? element.nextElementSibling! : element;
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(ringed);
        const room = parseFloat(outlineWidth) + parseFloat(outlineOffset);
        const box = ringed.getBoundingClientRect();
        let isCut = outlineStyle === "none";

        for (let parent = ringed.parentElement; parent; parent = parent.parentElement) {
          if (getComputedStyle(parent).overflowY === "visible") continue;

          const edge = parent.getBoundingClientRect();
          const left = edge.left + parent.clientLeft;
          const top = edge.top + parent.clientTop;

          isCut ||=
            box.left - room < left - 0.5 ||
            box.top - room < top - 0.5 ||
            box.right + room > left + parent.clientWidth + 0.5 ||
            box.bottom + room > top + parent.clientHeight + 0.5;

          // Nothing around it cuts a dialog.
          if (parent.matches(":modal")) break;
        }

        if (isCut) cut.push(element.getAttribute("aria-label") ?? ringed.textContent!);
      }

      return cut;
    });

test("the ring of the focus is whole in a low window, where the panels scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 420 });
  await page.goto("./");
  await button(page, "Play").focus();
  await page.keyboard.press("Tab");
  expect(await cutRings(page, ".start-card")).toEqual([]);
  await button(page, "How to play").press("Enter");
  expect(await cutRings(page, ".guide")).toEqual([]);
});

for (const size of [undefined, { width: 900, height: 420 }]) {
  test(`the ring of the focus is whole in the progress${size ? ", in a low window" : ""}`, async ({
    page,
  }) => {
    if (size) await page.setViewportSize(size);

    await page.addInitScript(() => {
      const capitals = { PT: { steps: 1, forward: 1, due: 1, isLearned: false } };

      localStorage.setItem("cities-quiz-progress", JSON.stringify({ version: 1, capitals }));
    });
    await page.goto("./");
    await button(page, "Play").focus();
    await page.keyboard.press("Tab");
    expect(await cutRings(page, ".settings")).toEqual([]);
    await button(page, "Your progress").press("Enter");
    expect(await cutRings(page, "dialog[open]")).toEqual([]);
    await page.getByRole("dialog").locator(".action").first().press("Enter");
    expect(await cutRings(page, "dialog[open] dialog[open]")).toEqual([]);
  });
}

test("the ring of the focus is whole on every button of every panel", async ({ page }) => {
  await page.goto("./");
  await button(page, "Play").focus();
  // From here on the browser shows the ring.
  await page.keyboard.press("Tab");
  expect(await cutRings(page, ".start-card")).toEqual([]);

  await button(page, "How to play").press("Enter");
  expect(await cutRings(page, ".guide")).toEqual([]);

  // The ring of the way out is whole while the rest scrolls too.
  await page.locator(".guide .scroller").evaluate((list) => list.scrollTo(0, 200));
  expect(await cutRings(page, ".guide .guide-head")).toEqual([]);
  await page.keyboard.press("Escape");

  await button(page, "Play").press("Enter");
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
  expect(await cutRings(page, ".question")).toEqual([]);
  expect(await cutRings(page, ".map-zoom")).toEqual([]);

  await button(page, "Map").press("Enter");
  expect(await cutRings(page, ".map-panel")).toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator(".map canvas").press("Enter");
  expect(await cutRings(page, ".panel")).toEqual([]);
  await button(page, "Confirm").press("Enter");
  expect(await cutRings(page, ".panel")).toEqual([]);

  await button(page, "Leave").press("Enter");
  expect(await cutRings(page, "dialog[open]")).toEqual([]);
  await page.getByRole("dialog").getByRole("button", { name: "Leave" }).press("Enter");

  await page.getByText("Reverse", { exact: true }).click();
  await button(page, "Play").press("Enter");
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
  expect(await cutRings(page, ".panel")).toEqual([]);

  for (let question = 1; question <= 10; question += 1) {
    await expect(page.getByText(`Capital ${question} of 10`)).toBeVisible();
    await page.keyboard.press("1");
    // Before, it would be a double tap.
    await page.waitForTimeout(400);
    await page.locator(".panel output + .action").press("Enter");
  }

  await expect(page.locator(".result-card")).toBeVisible();
  expect(await cutRings(page, ".result-card")).toEqual([]);
  await page.locator(".result-card").getByRole("button").last().press("Enter");

  await page.getByText("Explore", { exact: true }).click();
  await button(page, "Explore").press("Enter");
  await expect(page.locator(".map[data-bounds]")).toBeAttached();
  await button(page, "Find a country or capital").press("Enter");
  expect(await cutRings(page, ".country-list")).toEqual([]);
  await page.getByRole("searchbox").fill("Spain");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.locator(".country-card")).toBeVisible();
  expect(await cutRings(page, ".country-card")).toEqual([]);
});
