import { expect, test } from "vitest";

import { LIGHT, tint } from "./relief";
import { BORDER_ON_RELIEF, LAND } from "./style";

type Color = readonly number[];

const bytesOf = (color: string): Color =>
  [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));

/** What is seen when a colour goes over another one with this opacity. */
const over = (top: Color, under: Color, opacity: number): Color =>
  top.map((byte, index) => byte * opacity + under[index]! * (1 - opacity));

function luminance(color: Color) {
  const [red = 0, green = 0, blue = 0] = color.map((byte) => {
    const part = byte / 255;

    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast of two colours, as WCAG measures it. */
function contrast(one: Color, other: Color) {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);

  return (light + 0.05) / (dark + 0.05);
}

/** The colour of the land under each grey that a picture can have. */
const slopes = Array.from({ length: 256 }, (_, grey) => {
  const pixel = new Uint8ClampedArray([grey, grey, grey, 255]);

  tint(pixel);

  return over([...pixel.slice(0, 3)], bytesOf(LAND), pixel[3]! / 255);
});

const lightest = slopes.reduce((best, slope) =>
  luminance(slope) > luminance(best) ? slope : best,
);

test("flat land and the sea keep the colours of the map", () => {
  for (const grey of [204, 206, 208]) {
    const pixel = new Uint8ClampedArray([grey, grey, grey, 255]);

    tint(pixel);
    expect(pixel[3]).toBe(0);
  }
});

test("everything over the relief keeps its contrast on its lightest slope", () => {
  expect(luminance(lightest)).toBeCloseTo(
    luminance(over(LIGHT.color, bytesOf(LAND), LIGHT.most)),
    2,
  );

  // The outline of the pin and the points of the capitals are white.
  expect(contrast([255, 255, 255], lightest)).toBeGreaterThanOrEqual(3);
  expect(contrast(bytesOf(BORDER_ON_RELIEF), lightest)).toBeGreaterThanOrEqual(3);

  // The panels, `--glass` in styles.css, with their text and their quiet text.
  const glass = over([7, 28, 42], lightest, 0.68);

  expect(contrast(bytesOf("#eaf7fa"), glass)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(bytesOf("#b9d6de"), glass)).toBeGreaterThanOrEqual(4.5);
});
