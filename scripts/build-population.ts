/**
 * Builds src/data/population.json from the World Population Prospects of the United Nations. See
 * docs/data.md.
 *
 * Usage: npm run data:population
 */
import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { createGunzip } from "node:zlib";

import countries from "../src/data/countries.json" with { type: "json" };

const SOURCE =
  "https://population.un.org/wpp/assets/Excel%20Files/1_Indicator%20(Standard)/CSV_FILES/WPP2024_TotalPopulationBySex.csv.gz";

const OUTPUT = new URL("../src/data/population.json", import.meta.url);

/** The same for every country, on 1 July. */
const YEAR = 2026;

/** The columns of the source that are read. */
const COLUMNS = ["ISO2_code", "Variant", "Time", "PopTotal"] as const;

const response = await fetch(SOURCE);

if (!response.ok || !response.body) throw new Error(`${SOURCE} answered ${response.status}`);

/** The values of a line, where one with a comma is between quotes. */
const valuesOf = (line: string) =>
  [...line.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted ?? plain!);

/** In thousands of people, to three decimals. */
const found = new Map<string, number>();

let places: number[] | undefined;

const lines = createInterface({
  input: Readable.from(response.body).pipe(createGunzip()),
  crlfDelay: Infinity,
});

for await (const line of lines) {
  const values = valuesOf(line);

  if (!places) {
    places = COLUMNS.map((column) => values.indexOf(column));

    if (places.includes(-1)) throw new Error("The columns of the source have changed");

    continue;
  }

  const [code, variant, year, thousands] = places.map((place) => values[place]!);

  if (code && variant === "Medium" && year === String(YEAR)) found.set(code, Number(thousands));
}

/** To the nearest thousand: the figure is not more precise. The smallest countries keep every person. */
function round(thousands: number): number {
  return thousands < 10 ? Math.round(thousands * 1000) : Math.round(thousands) * 1000;
}

const people = Object.fromEntries(
  countries.map(({ code }) => {
    const thousands = found.get(code);

    if (!thousands) throw new Error(`${code} has no population`);

    return [code, round(thousands)];
  }),
);

await writeFile(OUTPUT, `${JSON.stringify({ year: YEAR, people }, null, 2)}\n`);

console.log(`${Object.keys(people).length} populations written`);
