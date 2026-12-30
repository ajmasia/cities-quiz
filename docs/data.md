# The game's data

Everything the game shows is kept in the repository, so it needs no API key and asks no other site for anything.
The tests do not use the network either.

| File | What it holds | Source |
| --- | --- | --- |
| `src/map/borders.json` | The shapes of the countries, with their code and no name | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2, scale 1:50m. Public domain |
| `src/data/countries.ts` | The countries that are asked, with their capital, its coordinates and the names in Spanish and English | [Wikidata](https://www.wikidata.org/), read on 2026-12-30. CC0 |
| `src/data/geonames.fixture.json` | The same capitals in a second source. Only the tests read it | [GeoNames](https://www.geonames.org/), `cities500` of 2026-12-30. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `src/data/exceptions.ts` | The capitals that need an explanation | This page |

The sounds are not files: the browser makes them from the notes in `src/sound/sounds.ts`, so they have no other origin and
no licence of their own.

## Borders

`npm run data:borders` downloads Natural Earth and writes the file again. It changes three things:

- It keeps only the country code. A territory with no ISO code has `null`, and is drawn like the rest.
- It rounds the coordinates to about 1 km near Europe, or 100 m for the smallest shapes, and to 10 km in the rest of the
  world, which is only seen from far away at the sides of a wide window. The other continents come from widening
  `DETAILED` in the script.
- It draws Crimea as part of Ukraine, as the General Assembly of the United Nations does (resolution 68/262). Natural
  Earth draws who controls a place, so it has Crimea in Russia.

## Countries

The countries of Europe are the 43 members of the United Nations that it places there, the Vatican and Cyprus.

The coordinates are those of Wikidata's item for each capital (property `P625`), rounded to about 10 m. The names are its
labels, except where they are not the everyday name: Czechia, Ireland and the Netherlands.

A test compares every capital with GeoNames and fails beyond 10 km. `npm run data:geonames` downloads GeoNames and writes
the second source again; it needs the `unzip` command. Never copy a coordinate from one source to the other: the test
would then compare a source with itself.

## Exceptions

One city is asked for each country. Where the capital needs an explanation, the game shows a note and may accept other
cities. The owner of the game reviews this table, and a test checks that the notes are the ones the game has.

| Country | Asked | Also accepted | Note in English | Note in Spanish |
| --- | --- | --- | --- | --- |
| Montenegro | Podgorica | Cetinje | Podgorica is the capital. Cetinje, the Old Royal Capital, is also accepted. | Podgorica es la capital. También se acepta Cetinje, la antigua capital real. |
| Netherlands | Amsterdam | The Hague | Amsterdam is the capital. The Hague, the seat of government, is also accepted. | Ámsterdam es la capital. También se acepta La Haya, la sede del Gobierno. |
| Switzerland | Bern | None | Swiss law names Bern the federal city, not the capital. | La ley suiza llama a Berna ciudad federal, no capital. |
