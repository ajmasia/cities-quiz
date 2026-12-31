import { expect, test } from "vitest";

import { countries, countriesOf } from "../data/countries";
import { languages } from "../i18n/language";
import { inOrder, search } from "./search";

/** What a player types on a keyboard with no accents. */
const typed = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^\p{L}\s-]/gu, "")
    .replace(/ʻ/g, "")
    .toUpperCase();

test.each(languages)("every country is found by its name and its capital in %s", (language) => {
  const lost = countries.filter(
    (country) =>
      !search(countries, typed(country.name[language]), language).includes(country) ||
      !search(countries, typed(country.capital.name[language]), language).includes(country),
  );

  expect(lost).toEqual([]);
});

test("the countries that start with the text go first", () => {
  const found = search(inOrder(countriesOf("africa"), "en"), "guinea", "en");

  expect(found.map(({ code }) => code)).toEqual(["GN", "GW", "GQ"]);
});

test("the list follows the alphabet of its language", () => {
  const names = inOrder(countriesOf("europe"), "es").map(({ name }) => name.es);

  expect(names.slice(0, 3)).toEqual(["Albania", "Alemania", "Andorra"]);
});
