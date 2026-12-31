import { LngLat, MercatorCoordinate } from "maplibre-gl";
import { expect, test } from "vitest";

import { AREAS, countriesOf } from "../data/countries";
import { centreOf, furthestZoom, keepInRegion, regions, regionWith, type Region } from "./camera";

const FIJI = { longitude: 178.44, latitude: -18.13 };

const middleOf = ({ west, east }: Region) => (west + east) / 2;

test.each(AREAS)("every capital of %s has some room around it", (area) => {
  const { west, east, north, south } = regions[area];

  const outside = countriesOf(area).filter(({ capital: { longitude, latitude } }) => {
    const point = MercatorCoordinate.fromLngLat([longitude, latitude]);
    const x = point.x - Math.round(point.x - middleOf(regions[area]));

    return (
      x < west + 0.003 || x > east - 0.003 || point.y < north + 0.003 || point.y > south - 0.003
    );
  });

  expect(outside).toEqual([]);
});

test("the map stays on Oceania on both sides of the 180th meridian", () => {
  const keep = (longitude: number) =>
    keepInRegion({ width: 800, height: 600 }, regions.oceania, new LngLat(longitude, -20), 5).center
      .lng;

  expect(keep(-175)).toBeCloseTo(-175);
  expect(keep(185)).toBeCloseTo(-175);
  expect(keep(175)).toBeCloseTo(175);
  // Beyond its edges, it stops at the nearest one.
  expect(keep(-120)).toBeCloseTo(-161);
  expect(keep(90)).toBeCloseTo(111);
});

test("the whole world has no edge at its sides, and a map cannot go further out than its area", () => {
  const size = { width: 375, height: 500 };
  const { center, zoom } = keepInRegion(size, regions.world, new LngLat(-150.5, 0), -5);

  expect(center.lng).toBeCloseTo(-150.5);
  expect(zoom).toBe(furthestZoom(size, regions.world));
});

test("a pin over the meridian hardly makes Oceania larger, and one far away makes it as large as it takes", () => {
  const near = regionWith(regions.oceania, [FIJI, { longitude: 181, latitude: -18 }]);

  expect(near.west).toBe(regions.oceania.west);
  expect(near.east).toBeLessThan(regions.oceania.east + 0.03);

  const far = regionWith(regions.oceania, [FIJI, { longitude: 300, latitude: -18 }]);

  expect(far.west).toBe(regions.oceania.west);
  expect(far.east).toBeCloseTo(300 / 360 + 0.5 + 0.07);
  expect(centreOf(regions.oceania).lng).toBeCloseTo(155);
});
