import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { countries } from "./countries";
import { population } from "./population";

test.each(countries)("$name.en has a flag and a population", ({ code }) => {
  expect(readFileSync(`public/flags/${code.toLowerCase()}.svg`, "utf8")).toContain("<svg");
  // From the Vatican to India.
  expect(population[code]).toBeGreaterThan(400);
  expect(population[code]).toBeLessThan(1.6e9);
});
