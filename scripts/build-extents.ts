/**
 * Builds src/map/extents.json from the borders and the capitals of the game. See docs/data.md.
 *
 * Usage: npm run data:extents
 */
import { writeFile } from "node:fs/promises";

import countries from "../src/data/countries.json" with { type: "json" };
import borders from "../src/map/borders.json" with { type: "json" };

/** West, south, east and north, in degrees. East goes beyond 180 on the other side of the meridian. */
type Extent = [west: number, south: number, east: number, north: number];

const OUTPUT = new URL("../src/map/extents.json", import.meta.url);

/** A shape is part of the main land from this size on, as a part of the largest one. */
const MAIN = 1 / 4;

/** How far an island can be from the main land and still count, as a part of its size. */
const NEAR = 1 / 4;

/** The same for the countries that are only small islands, in degrees. */
const NEAR_LEAST = 2;

const join = (one: Extent, other: Extent): Extent => [
  Math.min(one[0], other[0]),
  Math.min(one[1], other[1]),
  Math.max(one[2], other[2]),
  Math.max(one[3], other[3]),
];

function extentOf(code: string, longitude: number, latitude: number): Extent {
  const capital: Extent = [longitude, latitude, longitude, latitude];

  const shapes = borders.features
    .filter(({ properties }) => properties.code === code)
    .flatMap(({ geometry }) => geometry.coordinates)
    .map((polygon) => {
      const ring = polygon[0]!;
      const middle = (Math.min(...ring.map(([x]) => x!)) + Math.max(...ring.map(([x]) => x!))) / 2;
      // Every shape goes to the side of the 180th meridian where the capital is.
      const turn = 360 * Math.round((longitude - middle) / 360);
      const xs = ring.map(([x]) => x! + turn);
      const ys = ring.map(([, y]) => y!);

      const area =
        Math.abs(
          ring.reduce((sum, [x, y], index) => {
            const [nextX, nextY] = ring[(index + 1) % ring.length]!;

            return sum + x! * nextY! - nextX! * y!;
          }, 0),
        ) * Math.cos(((Math.min(...ys) + Math.max(...ys)) * Math.PI) / 360);

      const extent: Extent = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];

      return { extent, area };
    });

  const largest = Math.max(...shapes.map(({ area }) => area));

  const main = shapes
    .filter(({ area }) => area >= largest * MAIN)
    .reduce((whole, { extent }) => join(whole, extent), capital);

  const reach = Math.max(Math.max(main[2] - main[0], main[3] - main[1]) * NEAR, NEAR_LEAST);

  // What is far away, such as French Guiana, would leave the map too far to see the country.
  return shapes
    .filter(
      ({ extent: [west, south, east, north] }) =>
        west > main[0] - reach &&
        east < main[2] + reach &&
        south > main[1] - reach &&
        north < main[3] + reach,
    )
    .reduce((whole, { extent }) => join(whole, extent), main);
}

const extents = Object.fromEntries(
  countries.map(({ code, capital: { longitude, latitude } }) => [
    code,
    extentOf(code, longitude, latitude).map((degrees) => Number(degrees.toFixed(3))),
  ]),
);

await writeFile(OUTPUT, `${JSON.stringify(extents)}\n`);

console.log(`${countries.length} extents written`);
