import { LngLat, MercatorCoordinate } from "maplibre-gl";
import { expect, test } from "vitest";

import { AREAS, countriesOf, type Area, type Country } from "../data/countries";
import {
  centreOf,
  furthestZoom,
  inTurnOf,
  keepInRegion,
  keepOffPoles,
  longitudeIn,
  regionOfCountry,
  regions,
  regionWith,
  regionWithView,
  sizeOnScreen,
  viewOfCountry,
  type Region,
} from "./camera";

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

test("a map cannot go further out than its area, nor than one turn round the world", () => {
  const size = { width: 375, height: 500 };
  const { zoom } = keepInRegion(size, regions.world, new LngLat(0, 0), -5);

  expect(zoom).toBe(furthestZoom(size, regions.world));

  // A pin on the other side of the world from the capital.
  const both = regionWith(regions.world, [FIJI, { longitude: 350, latitude: 0 }]);

  expect(2 ** furthestZoom(size, both) * 512).toBeCloseTo(375 - 16);
  expect(keepInRegion(size, both, new LngLat(-140, 0), 2).center.lng).toBeCloseTo(-140);
});

test("a pin over the meridian hardly makes Oceania larger, and one far away makes it as large as it takes", () => {
  const near = regionWith(regions.oceania, [FIJI, { longitude: 181, latitude: -18 }]);

  expect(near.west).toBe(regions.oceania.west);
  expect(near.east).toBeLessThan(regions.oceania.east + 0.03);

  const far = regionWith(regions.oceania, [FIJI, { longitude: 300, latitude: -18 }]);

  expect(far.west).toBe(regions.oceania.west);
  expect(far.east).toBeCloseTo(300 / 360 + 0.5 + 0.07);
});

test("the land of the whole world is in the middle of a tall window, and its capitals of a wide one", () => {
  const tall = centreOf({ width: 375, height: 450 }, regions.world);
  const wide = centreOf({ width: 1280, height: 500 }, regions.world);

  expect(tall.lat).toBeGreaterThan(wide.lat + 10);
  expect(MercatorCoordinate.fromLngLat(wide).y).toBeCloseTo(
    (regions.world.north + regions.world.south) / 2,
  );
});

test("the globe stays off the poles, where a flight would start with a jump", () => {
  expect(keepOffPoles(new LngLat(10, -89), 0).center).toEqual(new LngLat(10, -70));
  expect(keepOffPoles(new LngLat(10, 22), 0).center).toEqual(new LngLat(10, 22));
});

test.each([
  ["a desktop", { width: 1280, height: 720 }, { top: 90, bottom: 150 }],
  ["a phone", { width: 375, height: 667 }, { top: 130, bottom: 240 }],
  ["a phone on its side", { width: 667, height: 375 }, { top: 70, bottom: 140 }],
])("every country can be seen whole between the panels of %s", (_, size, covered) => {
  const free = { width: size.width, height: size.height - covered.top - covered.bottom };

  const isWhole = (area: Area, { code, capital }: Country) => {
    const start = MercatorCoordinate.fromLngLat(centreOf(free, regions[area]));
    const x = inTurnOf(regions[area], start.x);
    const country = regionOfCountry(code, x);
    const zoom = furthestZoom(free, regions[area]);
    const view = viewOfCountry(size, covered, country, { x, y: start.y, zoom });

    // The limits of the map have to let the camera go there.
    const region = regionWithView(regions[area], size, covered, view);
    const kept = keepInRegion(
      free,
      region,
      new MercatorCoordinate(view.x, view.y).toLngLat(),
      view.zoom,
    );
    const centre = MercatorCoordinate.fromLngLat(kept.center);
    const pixels = 512 * 2 ** kept.zoom;
    const across = inTurnOf(region, centre.x);
    const place = MercatorCoordinate.fromLngLat([capital.longitude, capital.latitude]);

    return (
      (country.west - across) * pixels > 47 - free.width / 2 &&
      (country.east - across) * pixels < free.width / 2 - 79 &&
      (country.north - centre.y) * pixels > -free.height / 2 &&
      (country.south - centre.y) * pixels < free.height / 2 &&
      place.y > country.north - 1e-5 &&
      place.y < country.south + 1e-5
    );
  };

  for (const area of AREAS) {
    expect(countriesOf(area).filter((country) => !isWhole(area, country))).toEqual([]);
  }
});

test("the map comes closer to a small country, and stays where it is for one in view", () => {
  const size = { width: 1280, height: 720 };
  const covered = { top: 90, bottom: 150 };
  const now = { x: 0.53, y: 0.36, zoom: 3.5 };
  const malta = regionOfCountry("MT", now.x);
  const closer = viewOfCountry(size, covered, malta, now);

  expect(sizeOnScreen(malta, now.zoom)).toBeLessThan(20);
  expect(closer.zoom).toBe(5);
  expect(viewOfCountry(size, covered, regionOfCountry("AT", now.x), now)).toBe(now);
});

test.each([
  ["world", -171.76, 188.24],
  ["oceania", -171.76, 188.24],
  ["world", -99.1, -99.1],
  ["europe", 12.5, 12.5],
] as const)("in a map of %s, the longitude %f is drawn at %f", (area, longitude, drawn) => {
  expect(longitudeIn(regions[area], longitude)).toBeCloseTo(drawn);
});
