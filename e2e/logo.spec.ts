import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  test(`the start page shows the logo with the game's name in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("./");

    const logo = page.locator(".brand img");

    await expect(logo).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("heading", { name: "Cities Quiz" })).toBeInViewport({ ratio: 1 });
    expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });
}

test("the page links icons for the browser tab and the home screen", async ({ page }) => {
  await page.goto("./");

  const links = await page.evaluate(async () => {
    const href = (rel: string) =>
      document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)!.href;

    const size = async (url: string) => {
      const image = new Image();

      image.src = url;
      await image.decode();

      return `${image.naturalWidth}x${image.naturalHeight}`;
    };

    const manifestUrl = href("manifest");
    const manifest = await (await fetch(manifestUrl)).json();

    const icons = manifest.icons.map(async (icon: { src: string; sizes: string }) => ({
      declared: icon.sizes,
      actual: await size(new URL(icon.src, manifestUrl).href),
    }));

    return {
      tab: await size(href("icon")),
      apple: await size(href("apple-touch-icon")),
      manifest: await Promise.all(icons),
    };
  });

  expect(links.tab).not.toBe("0x0");
  expect(links.apple).toBe("180x180");
  expect(links.manifest).toEqual([
    { declared: "192x192", actual: "192x192" },
    { declared: "512x512", actual: "512x512" },
    { declared: "512x512", actual: "512x512" },
  ]);
});
