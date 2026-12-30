import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { countries, type City } from "./countries";
import { exceptions } from "./exceptions";
import geonames from "./geonames.fixture.json";

const EUROPE =
  "AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA";

const MAX_DISTANCE_KM = 10;

/** Great-circle distance (haversine) on a sphere of the Earth's mean radius. */
function distanceKm(a: Omit<City, "name">, b: Omit<City, "name">): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitude = Math.sin(radians(b.latitude - a.latitude) / 2) ** 2;
  const longitude = Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;

  const chord =
    latitude + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * longitude;

  return 2 * 6371 * Math.asin(Math.sqrt(chord));
}

test("the 45 countries of Europe are there, once each", () => {
  const codes = countries
    .filter(({ continent }) => continent === "europe")
    .map(({ code }) => code)
    .toSorted();

  expect(codes).toEqual(EUROPE.split(" "));
});

test.each(countries)("$name.en has its names in both languages", ({ name, capital }) => {
  for (const text of [name.en, name.es, capital.name.en, capital.name.es]) {
    expect(text.trim()).not.toBe("");
  }
});

test.each(countries)("the capital of $name.en is where GeoNames places it", (country) => {
  const reference = geonames.find((city) => city.isCapital && city.country === country.code);

  expect(reference).toBeDefined();
  expect(distanceKm(country.capital, reference!)).toBeLessThanOrEqual(MAX_DISTANCE_KM);
});

describe("exceptions", () => {
  const document = readFileSync("docs/data.md", "utf8");

  test("they are the Netherlands, Montenegro and Switzerland, with their accepted cities", () => {
    const accepted = Object.entries(exceptions).map(([code, exception]) => [
      code,
      exception.accepted.map(({ name }) => name.en),
    ]);

    expect(Object.fromEntries(accepted)).toEqual({ CH: [], ME: ["Cetinje"], NL: ["The Hague"] });
  });

  test.each(Object.entries(exceptions))("%s is documented as the game shows it", (_, { note }) => {
    expect(document).toContain(note.en);
    expect(document).toContain(note.es);
  });

  test.each(Object.values(exceptions).flatMap(({ accepted }) => accepted))(
    "$name.en is where GeoNames places it",
    (city) => {
      const reference = geonames.find(({ name }) => name === city.name.en);

      expect(reference).toBeDefined();
      expect(distanceKm(city, reference!)).toBeLessThanOrEqual(MAX_DISTANCE_KM);
    },
  );
});
