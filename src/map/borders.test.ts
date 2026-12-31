import { expect, test } from "vitest";

import { countries, type City } from "../data/countries";
import borders from "./borders.json";

/** Every shape of each code: some islands of Australia are apart from it. */
const shapes = new Map(
  borders.features.map(({ properties: { code } }) => [
    code,
    borders.features
      .filter(({ properties }) => properties.code === code)
      .flatMap(({ geometry }) => geometry.coordinates),
  ]),
);

const isNear = (place: number[], { longitude, latitude }: City) => {
  const across = (place[0]! - longitude) * Math.cos((latitude * Math.PI) / 180);

  return Math.hypot(across, place[1]! - latitude) < 0.1;
};

/** The code of the country that has this place inside its outer borders. */
function ownerOf(longitude: number, latitude: number) {
  const isInside = (ring: number[][]) =>
    ring.filter(([x = 0, y = 0], index) => {
      const [nextX = 0, nextY = 0] = ring[(index + 1) % ring.length]!;

      return (
        y > latitude !== nextY > latitude &&
        longitude < x + ((latitude - y) / (nextY - y)) * (nextX - x)
      );
    }).length %
      2 ===
    1;

  return [...shapes].find(([, polygons]) => polygons.some(([outer]) => isInside(outer!)))?.[0];
}

test.each(countries)("$name.en has its borders, in detail", ({ code }) => {
  const numbers = shapes.get(code)?.flat(3) ?? [];

  expect(numbers.length).toBeGreaterThan(0);
  // With one decimal, a border can be 5 km away from its place.
  expect(numbers.some((number) => Number(number.toFixed(1)) !== number)).toBe(true);
});

test("every capital is in its country, or on its coast", () => {
  const lost = countries.filter(
    ({ code, capital }) =>
      ownerOf(capital.longitude, capital.latitude) !== code &&
      !shapes.get(code)?.some(([outer]) => outer!.some((place) => isNear(place, capital))),
  );

  // Both are on a long straight stretch of coast, far from its corners.
  expect(lost.map(({ code }) => code)).toEqual(["AO", "SO"]);
});

test.each(["RU", "FJ"])("%s has no border along the 180th meridian", (code) => {
  const isOnIt = (place: number[] | undefined) => Math.abs(place?.[0] ?? 0) === 180;

  const cuts = shapes
    .get(code)
    ?.flatMap(([outer]) =>
      outer!.filter((place, index) => isOnIt(place) && isOnIt(outer![index + 1])),
    );

  expect(cuts).toEqual([]);
});

test.each(["EH", "TW", "XK", "GL", "PR"])("%s is on the map and is not asked", (code) => {
  expect(shapes.has(code)).toBe(true);
  expect(countries.map((country) => country.code)).not.toContain(code);
});

test.each([
  ["Simferopol", 34.1, 45, "UA"],
  ["the Golan Heights", 35.8, 33, "SY"],
  ["Haifa", 35.05, 32.75, "IL"],
  ["Laayoune", -13.1, 27.1, "EH"],
  ["Tan-Tan", -11, 28.4, "MA"],
  ["Hargeisa", 44.06, 9.56, "SO"],
])("%s is where the United Nations places it", (_, longitude, latitude, code) => {
  expect(ownerOf(longitude, latitude)).toBe(code);
});
