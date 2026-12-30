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

const SOURCE = "https://download.geonames.org/export/dump/cities500.zip";
const OUTPUT = new URL("../src/data/geonames.fixture.json", import.meta.url);

const response = await fetch(SOURCE);

if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);

const folder = await mkdtemp(join(tmpdir(), "geonames-"));
const archive = join(folder, "cities500.zip");

await writeFile(archive, response.body ?? "");

const table = execFileSync("unzip", ["-p", archive], {
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
});

await rm(folder, { recursive: true });

const codes = new Set<string>(countries.map(({ code }) => code));

const accepted = new Set(
  Object.values(exceptions).flatMap((exception) => exception.accepted.map(({ name }) => name.en)),
);

const cities = table
  .split("\n")
  .map((line) => line.split("\t"))
  .map((columns) => ({
    id: Number(columns[0]),
    country: columns[8] ?? "",
    name: columns[1] ?? "",
    // PPLC is GeoNames' code for the capital of a country.
    isCapital: columns[7] === "PPLC",
    longitude: Number(columns[5]),
    latitude: Number(columns[4]),
  }))
  .filter(({ country, name, isCapital }) => codes.has(country) && (isCapital || accepted.has(name)))
  .toSorted((a, b) => a.country.localeCompare(b.country) || a.name.localeCompare(b.name));

await writeFile(OUTPUT, `${JSON.stringify(cities, null, 2)}\n`);

console.log(`${cities.length} cities written`);
