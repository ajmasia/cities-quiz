/**
 * Builds src/data/countries.json from Wikidata. See docs/data.md.
 *
 * Usage: npm run data:capitals
 */
import { writeFile } from "node:fs/promises";

import type { Continent, Country } from "../src/data/countries.ts";

const SOURCE = "https://query.wikidata.org/sparql";
const OUTPUT = new URL("../src/data/countries.json", import.meta.url);

/** The regions of the United Nations, but for Cyprus, which the game has in Europe. */
const CONTINENTS: Record<Continent, string> = {
  africa:
    "AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW",
  america:
    "AG AR BB BO BR BS BZ CA CL CO CR CU DM DO EC GD GT GY HN HT JM KN LC MX NI PA PE PY SR SV TT US UY VC VE",
  asia: "AE AF AM AZ BD BH BN BT CN GE ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR UZ VN YE",
  europe:
    "AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA",
  oceania: "AU FJ FM KI MH NR NZ PG PW SB TO TV VU WS",
};

/** The capital that is asked where Wikidata gives several. exceptions.ts has the others. */
const CAPITALS: Record<string, string> = {
  BO: "Q2907",
  LK: "Q41963",
  PS: "Q158119",
  SZ: "Q3904",
  YE: "Q2471",
  ZA: "Q3926",
};

/**
 * Where Wikidata's label is not the everyday name or, in Spanish, the one that the RAE recommends.
 * Naoero and Esuatini are exceptions, which docs/data.md explains.
 */
const NAMES: Record<string, { country?: Names; capital?: Names }> = {
  AE: { capital: { es: "Abu Dabi" } },
  CN: { country: { en: "China", es: "China" } },
  CZ: { country: { en: "Czechia", es: "Chequia" } },
  FM: { country: { en: "Micronesia", es: "Micronesia" } },
  IE: { country: { en: "Ireland" } },
  IN: { capital: { es: "Nueva Deli" } },
  LK: { capital: { es: "Sri Jayawardenepura Kotte" } },
  NL: { country: { en: "Netherlands", es: "Países Bajos" } },
  NR: { country: { en: "Naoero", es: "Naoero" }, capital: { en: "Yaren" } },
  PG: { capital: { es: "Port Moresby" } },
  SZ: { country: { es: "Esuatini" } },
};

type Names = Partial<Record<"en" | "es", string>>;

type Row = Record<
  "code" | "country" | "countryEn" | "countryEs" | "capital" | "capitalEn" | "capitalEs" | "place",
  { value: string }
>;

const codes = Object.values(CONTINENTS).flatMap((list) => list.split(" "));

// A label in "mul" is the same in every language.
const query = `
  SELECT * WHERE {
    VALUES ?code { ${codes.map((code) => `"${code}"`).join(" ")} }
    ?country wdt:P297 ?code; wdt:P36 ?capital.
    ?capital wdt:P625 ?place.
    ${["country", "capital"]
      .flatMap((item) =>
        ["En", "Es"].map(
          (language) => `
    OPTIONAL { ?${item} rdfs:label ?${item}${language}Own. FILTER(LANG(?${item}${language}Own) = "${language.toLowerCase()}") }
    OPTIONAL { ?${item} rdfs:label ?${item}${language}Mul. FILTER(LANG(?${item}${language}Mul) = "mul") }
    BIND(COALESCE(?${item}${language}Own, ?${item}${language}Mul) AS ?${item}${language})`,
        ),
      )
      .join("")}
  }`;

const response = await fetch(SOURCE, {
  method: "POST",
  body: new URLSearchParams({ query }),
  headers: {
    Accept: "application/sparql-results+json",
    "User-Agent": "Mozilla/5.0 (compatible; data-script/1.0)",
  },
});

if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);

const { results } = (await response.json()) as { results: { bindings: Row[] } };

const idOf = ({ value }: { value: string }) => value.slice(value.lastIndexOf("/") + 1);

/** The oldest item goes first: Cyprus is also an island, and a few capitals have two places. */
const rows = results.bindings.toSorted(
  (a, b) =>
    Number(idOf(a.country).slice(1)) - Number(idOf(b.country).slice(1)) ||
    a.place.value.localeCompare(b.place.value),
);

function countryOf(code: string, continent: Continent): Country {
  const own = rows.filter((row) => row.code.value === code);
  const capitals = new Set(own.map(({ capital }) => idOf(capital)));
  const capital = CAPITALS[code] ?? [...capitals][0];
  const row = own.find((candidate) => idOf(candidate.capital) === capital);

  if (!row) throw new Error(`Wikidata has no capital for ${code}`);

  if (capitals.size > 1 && !CAPITALS[code]) throw new Error(`Choose the capital of ${code}`);

  const [longitude, latitude] = row.place.value.slice("Point(".length, -1).split(" ").map(Number);
  const names = NAMES[code];

  if (longitude === undefined || latitude === undefined) throw new Error(`${code} has no place`);

  return {
    code,
    continent,
    name: { en: row.countryEn.value, es: row.countryEs.value, ...names?.country },
    capital: {
      name: { en: row.capitalEn.value, es: row.capitalEs.value, ...names?.capital },
      longitude: Number(longitude.toFixed(4)),
      latitude: Number(latitude.toFixed(4)),
    },
  };
}

const countries = (Object.entries(CONTINENTS) as [Continent, string][])
  .flatMap(([continent, list]) => list.split(" ").map((code) => countryOf(code, continent)))
  .toSorted((a, b) => (a.code < b.code ? -1 : 1));

await writeFile(OUTPUT, `${JSON.stringify(countries, null, 2)}\n`);

console.log(`${countries.length} countries written`);
