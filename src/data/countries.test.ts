import { readFileSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { countries, countriesOf, type City } from "./countries";
import { exceptions } from "./exceptions";
import geonames from "./geonames.fixture.json";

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

test("there are 195 countries, once each, in five continents", () => {
  expect(new Set(countries.map(({ code }) => code)).size).toBe(195);
  expect(countries).toHaveLength(195);

  expect(
    (["africa", "america", "asia", "europe", "oceania"] as const).map(
      (continent) => countriesOf(continent).length,
    ),
  ).toEqual([54, 35, 47, 45, 14]);
});

/** The ones that other lists place somewhere else. */
test.each([
  ["CY", "europe"],
  ["RU", "europe"],
  ["TR", "asia"],
  ["GE", "asia"],
  ["PS", "asia"],
  ["EG", "africa"],
])("%s is in %s", (code, continent) => {
  expect(countries.find((country) => country.code === code)?.continent).toBe(continent);
});

test.each(countries)("$name.en has its code, names and place", ({ code, name, capital }) => {
  expect(code).toMatch(/^[A-Z]{2}$/);
  expect(Math.abs(capital.longitude)).toBeLessThanOrEqual(180);
  expect(Math.abs(capital.latitude)).toBeLessThanOrEqual(90);

  for (const text of [name.en, name.es, capital.name.en, capital.name.es]) {
    expect(text.trim()).not.toBe("");
  }
});

test.each(countries)("the capital of $name.en is where GeoNames places it", (country) => {
  const reference = geonames.find((city) => city.isAsked && city.country === country.code);

  expect(reference).toBeDefined();
  expect(distanceKm(country.capital, reference!)).toBeLessThanOrEqual(MAX_DISTANCE_KM);
});

test("Naoero and Esuatini have the names that the owner chose", () => {
  const nameOf = (code: string) => countries.find((country) => country.code === code)?.name;

  expect(nameOf("NR")).toEqual({ en: "Naoero", es: "Naoero" });
  expect(nameOf("SZ")).toEqual({ en: "Eswatini", es: "Esuatini" });
});

describe("exceptions", () => {
  const document = readFileSync("docs/data.md", "utf8");

  test("they are the ones of the spec, with their accepted cities", () => {
    const accepted = Object.entries(exceptions).map(([code, exception]) => [
      code,
      exception.accepted.map(({ name }) => name.en),
    ]);

    expect(Object.fromEntries(accepted)).toEqual({
      BI: ["Bujumbura"],
      BJ: ["Cotonou"],
      BO: ["La Paz"],
      CH: [],
      CI: ["Abidjan"],
      GQ: ["Malabo"],
      IL: ["Tel Aviv"],
      LK: ["Colombo"],
      ME: ["Cetinje"],
      MY: ["Putrajaya"],
      NL: ["The Hague"],
      NR: [],
      PS: ["East Jerusalem"],
      SZ: ["Lobamba"],
      TZ: ["Dar es Salaam"],
      YE: ["Aden"],
      ZA: ["Cape Town", "Bloemfontein"],
    });
  });

  test.each([
    ["BI", "Gitega"],
    ["BJ", "Porto-Novo"],
    ["BO", "Sucre"],
    ["CI", "Yamoussoukro"],
    ["GQ", "Ciudad de la Paz"],
    ["ID", "Jakarta"],
    ["IL", "Jerusalem"],
    ["LK", "Sri Jayawardenepura Kotte"],
    ["MY", "Kuala Lumpur"],
    ["NR", "Yaren"],
    ["PS", "Ramallah"],
    ["SZ", "Mbabane"],
    ["TZ", "Dodoma"],
    ["YE", "Sanaa"],
    ["ZA", "Pretoria"],
  ])("%s asks for %s", (code, city) => {
    expect(countries.find((country) => country.code === code)?.capital.name.en).toBe(city);
  });

  test.each(Object.entries(exceptions))("%s is documented as the game shows it", (_, { note }) => {
    expect(document).toContain(note.en);
    expect(document).toContain(note.es);
  });

  test.each(
    Object.entries(exceptions).flatMap(([code, { accepted }]) =>
      accepted.map((city) => ({ ...city, code })),
    ),
  )("$name.en is where GeoNames places it", (city) => {
    const reference = geonames.find(
      ({ country, name }) => country === city.code && name === city.name.en,
    );

    expect(reference).toBeDefined();
    expect(distanceKm(city, reference!)).toBeLessThanOrEqual(MAX_DISTANCE_KM);
  });
});
