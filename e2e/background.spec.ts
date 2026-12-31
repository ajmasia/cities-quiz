import { expect, test, type Page } from "@playwright/test";

import { backgrounds, type BackgroundName } from "../src/sound/background";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** What the page leaves on `window` for these tests. */
interface Recording {
  /** The oscillators that sound. */
  live: Set<OscillatorNode>;
  /** How long the last oscillator told to stop had left, in seconds. */
  lastStop: number;
  /** How loud the page was, with the seconds from the start of the first oscillator. */
  levels: [time: number, level: number][];
}

/** Watches every oscillator of the page, and how loud all of them are together. */
function record() {
  const recording: Recording = { live: new Set(), lastStop: 0, levels: [] };
  const { start, stop } = OscillatorNode.prototype;
  const { connect } = AudioNode.prototype as { connect: (target: AudioNode) => AudioNode };
  let meter: AnalyserNode | undefined;

  OscillatorNode.prototype.start = function (when) {
    if (!meter) {
      const { context } = this;
      const from = context.currentTime;
      const wave = new Float32Array(4096);

      meter = new AnalyserNode(context, { fftSize: wave.length });

      setInterval(() => {
        meter!.getFloatTimeDomainData(wave);

        const level = Math.hypot(...wave) / Math.sqrt(wave.length);

        recording.levels.push([context.currentTime - from, level]);
      }, 50);
    }

    recording.live.add(this);
    this.addEventListener("ended", () => recording.live.delete(this));
    start.call(this, when);
  };

  OscillatorNode.prototype.stop = function (when = 0) {
    recording.lastStop = when - this.context.currentTime;
    stop.call(this, when);
  };

  AudioNode.prototype.connect = function (this: AudioNode, target: AudioNode) {
    if (target instanceof AudioDestinationNode) {
      // The first sound of the page has made the meter before it reaches the speakers.
      setTimeout(() => meter && connect.call(this, meter));
    }

    return connect.call(this, target);
  } as typeof AudioNode.prototype.connect;

  Object.assign(window, { recording });
}

test.beforeEach(({ page }) => page.addInitScript(record));

const recordingOf = <Value>(page: Page, read: (recording: Recording) => Value) =>
  page.evaluate<Value>(`(${read.toString()})(window.recording)`);

/** Waits until this background is the only one that sounds, or none is. */
async function expectBackground(page: Page, name: BackgroundName | undefined) {
  // Only the voices of a chord are out of tune.
  const chord = () =>
    recordingOf(page, ({ live }) =>
      [...live]
        .filter(({ type, detune }) => type === "triangle" && detune.value !== 0)
        .map(({ frequency }) => Math.round(69 + 12 * Math.log2(frequency.value / 440)))
        .sort((one, other) => one - other),
    );

  await expect
    .poll(chord)
    .toEqual(name ? backgrounds[name].chord.flatMap((key) => [key, key]) : []);
}

/** Checks that nothing sounds, and that nothing starts later either. */
async function expectSilence(page: Page) {
  await expect.poll(() => recordingOf(page, ({ live }) => live.size)).toBe(0);
  await page.waitForTimeout(3000);
  expect(await recordingOf(page, ({ live }) => live.size)).toBe(0);
}

async function setHidden(page: Page, isHidden: boolean) {
  await page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
}

/** Taps the map at its left edge and confirms, far from every capital. */
async function miss(page: Page) {
  const { height } = page.viewportSize()!;

  await page.locator(".map canvas").click({ position: { x: 2, y: height * 0.6 } });
  await button(page, "Confirm").click();
}

/** Plays a game of Africa where every guess is far away, and opens its result. */
async function playBadly(page: Page) {
  const next = page.locator(".panel output + .action");

  await page.getByText("Africa", { exact: true }).click();
  await button(page, "Play").click();

  for (let isLast = false; !isLast;) {
    await miss(page);
    isLast = (await next.textContent()) === "See the result";
    // An answer waits longer than a double tap.
    await page.waitForTimeout(400);

    if (isLast) await expectBackground(page, undefined);

    await next.click();
  }
}

/** The most that a miss takes: ten of 250 do not end the 3000 km of Africa, and one with no limit does. */
const chooseMost = (page: Page, most: number) =>
  page.addInitScript((value) => localStorage.setItem("cities-quiz-distances", value), `50,${most}`);

test(
  "the start has a background from Enter until Play, and a game has none",
  {
    tag: "@enter",
  },
  async ({ page }) => {
    await page.goto("./");
    await expect(button(page, "Enter")).toBeVisible();
    await expectSilence(page);
    await expect(button(page, "Play")).toBeHidden();

    await button(page, "Enter").click();
    await expectBackground(page, "start");
    // Its first bell has rung.
    await expect
      .poll(() => recordingOf(page, ({ levels }) => levels.at(-1)?.[0] ?? 0))
      .toBeGreaterThan(4);

    const levels = await recordingOf(page, (recording) => recording.levels);

    const loudest = (from: number, to: number) =>
      Math.max(...levels.filter(([time]) => time >= from && time < to).map(([, level]) => level));

    // The press is silent, and then it comes in little by little.
    expect(loudest(0, 0.55)).toBe(0);
    expect(loudest(3, 4)).toBeGreaterThan(0.005);
    expect(loudest(0, 1.2)).toBeLessThan(loudest(3, 4) / 5);

    await button(page, "Play").click();
    // It goes little by little too, while the taking off sounds.
    expect(await recordingOf(page, ({ lastStop }) => lastStop)).toBeGreaterThan(0.5);
    await expectBackground(page, undefined);
    await miss(page);
    await expectSilence(page);
  },
);

test(
  "Play in the silence after Enter leaves only the taking off",
  { tag: "@enter" },
  async ({ page }) => {
    await page.goto("./");
    await expect(button(page, "Enter")).toBeVisible();

    // The page presses both itself, because a slow test would be late.
    await button(page, "Enter").evaluate(async (enter: HTMLElement) => {
      enter.click();
      await new Promise((resolve) => setTimeout(resolve, 100));
      document.querySelector<HTMLElement>(".start-actions [type=submit]")!.click();
    });

    // The background goes before it is heard, and not little by little.
    await expect.poll(() => recordingOf(page, ({ lastStop }) => lastStop)).toBeGreaterThan(0);
    expect(await recordingOf(page, ({ lastStop }) => lastStop)).toBeLessThan(0.2);
    await expectBackground(page, undefined);
  },
);

test("Explore has no background, and the start has its own again after it", async ({ page }) => {
  await page.goto("./");
  await page.getByText("Explore", { exact: true }).click();
  await expectBackground(page, "start");
  await button(page, "Explore").click();
  await expectBackground(page, undefined);
  await button(page, "Leave").click();
  await expectBackground(page, "start");
});

test("Reverse has no background until its result", async ({ page }) => {
  await page.goto("./");
  await page.getByText("Reverse", { exact: true }).click();
  await expectBackground(page, "start");
  await button(page, "Play").click();
  await expectBackground(page, undefined);

  for (let question = 1; question <= 10; question += 1) {
    await page.keyboard.press("1");
    await expectBackground(page, undefined);
    await page.locator(".panel output + .action").press("Enter");
  }

  const hasWon = await page.getByRole("heading", { name: "You won!" }).isVisible();

  await expectBackground(page, hasWon ? "won" : "lost");
});

test("winning has its own background, that goes on until the player leaves", async ({ page }) => {
  await chooseMost(page, 250);
  await page.goto("./");
  await playBadly(page);
  await expect(page.getByRole("heading", { name: "You won!" })).toBeVisible();
  await expectBackground(page, "won");
  await button(page, "Play again").click();
  await expectBackground(page, "start");
});

test("losing has its own background, that the button and a hidden page silence", async ({
  page,
}) => {
  await chooseMost(page, Infinity);
  await page.goto("./");
  await playBadly(page);
  await expect(page.getByRole("heading", { name: "Out of kilometres" })).toBeVisible();
  await expectBackground(page, "lost");

  await setHidden(page, true);
  expect(await recordingOf(page, ({ lastStop }) => lastStop)).toBeLessThan(0.2);
  await expectSilence(page);
  await setHidden(page, false);
  await expectBackground(page, "lost");

  await button(page, "Play again").click();
  await expectBackground(page, "start");
  await button(page, "Sound").click();
  expect(await recordingOf(page, ({ lastStop }) => lastStop)).toBeLessThan(0.2);
  await expectSilence(page);
  await button(page, "Sound").click();
  await expectBackground(page, "start");

  // It stays muted for the next visit.
  await button(page, "Sound").click();
  await page.reload();
  await page.getByText("Easy").click();
  await setHidden(page, true);
  await setHidden(page, false);
  await expectSilence(page);
});

test("the start opens by itself, with its background, where the browser allows sound", async ({
  page,
}) => {
  await page.goto("./");
  await expect(button(page, "Play")).toBeVisible();
  await expect(button(page, "Enter")).toHaveCount(0);
  await expectBackground(page, "start");
});
