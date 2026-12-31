/**
 * Builds the second source that the capitals are checked against, from GeoNames. See docs/data.md.
 *
 * Usage: npm run data:geonames (it needs the `unzip` command)
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { countries } from "../src/data/countries.ts";
import { exceptions } from "../src/data/exceptions.ts";

const SOURCE = "https://download.geonames.org/export/dump";
const OUTPUT = new URL("../src/data/geonames.fixture.json", import.meta.url);

/**
 * The city that is asked, by its number in GeoNames, where its capital (PPLC) is another one or
 * none. In Oman its capital is the new centre of Muscat, 19 km away from the old city.
 */
const ASKED: Record<string, number> = { IL: 281184, LK: 1238992, OM: 13440507, PS: 282239 };

/** The rows of one of GeoNames' tables, already split into columns. */
async function download(name: string): Promise<string[][]> {
  const response = await fetch(`${SOURCE}/${name}.zip`);

  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);

  const folder = await mkdtemp(join(tmpdir(), "geonames-"));
  const archive = join(folder, `${name}.zip`);

  await writeFile(archive, response.body ?? "");

  const table = execFileSync("unzip", ["-p", archive, `${name}.txt`], {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });

  await rm(folder, { recursive: true });

  return table.split("\n").map((line) => line.split("\t"));
}

// The old city of Muscat has no population there, so it is only in the table of its country.
const [towns, oman] = await Promise.all([download("cities500"), download("OM")]);

const places = [...towns, ...oman.filter(([id]) => Number(id) === ASKED.OM)].map((columns) => ({
  id: Number(columns[0]),
  country: columns[8] ?? "",
  name: columns[1] ?? "",
  isCapital: columns[7] === "PPLC",
  population: Number(columns[14]),
  longitude: Number(columns[5]),
  latitude: Number(columns[4]),
}));

const cities = countries.flatMap(({ code }) => {
  const own = places.filter(({ country }) => country === code);
  const asked = own.filter(({ id, isCapital }) => (ASKED[code] ? id === ASKED[code] : isCapital));

  if (asked.length !== 1) throw new Error(`GeoNames has ${asked.length} capitals for ${code}`);

  const accepted = (exceptions[code]?.accepted ?? []).map(({ name }) => {
    const [largest] = own
      .filter((place) => place.name === name.en)
      .toSorted((a, b) => b.population - a.population);

    if (!largest) throw new Error(`GeoNames has no ${name.en} in ${code}`);

    return largest;
  });

  return [...asked, ...accepted].map(({ id, country, name, longitude, latitude }, index) => ({
    id,
    country,
    name,
    isAsked: index === 0,
    longitude,
    latitude,
  }));
});

await writeFile(OUTPUT, `${JSON.stringify(cities, null, 2)}\n`);

console.log(`${cities.length} cities written`);
