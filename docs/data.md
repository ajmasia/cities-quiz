# The game's data

Everything the game shows is kept in the repository, so it needs no API key and asks no other site for anything.
The tests do not use the network either.

| File | What it holds | Source |
| --- | --- | --- |
| `src/map/borders.json` | The shapes of the countries, with their code and no name | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2, scale 1:50m. Public domain |
| `src/map/rivers.json` | The rivers and the lakes, with how large each one is and no name | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2, scale 1:50m. Public domain |
| `public/relief/` | The relief of the land, as grey pictures | [Natural Earth](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/), shaded relief at 1:50m, version 2.0.0. Public domain |
| `src/data/countries.json` | The 195 countries, with their continent, their capital, its coordinates and the names in Spanish and English | [Wikidata](https://www.wikidata.org/), read on 2026-12-31. CC0 |
| `src/data/geonames.fixture.json` | The same capitals, and the other cities that are accepted, in a second source. Only the tests read it | [GeoNames](https://www.geonames.org/), `cities500` and `OM` of 2026-12-31. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `src/data/population.json` | The population of the 195 countries in 2026 | [World Population Prospects 2024](https://population.un.org/wpp/) of the United Nations. [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) |
| `public/flags/` | The flag of each of the 195 countries, as an SVG drawing | [flag-icons](https://github.com/lipis/flag-icons) 7.10.0. [MIT](../public/flags/LICENSE) |
| `src/map/extents.json` | Where each country starts and ends, for the map to show it whole | The two files of borders and countries |
| `src/data/exceptions.ts` | The capitals that need an explanation | This page |

The sounds are not files: the browser makes them from the notes in `src/sound/sounds.ts`, so they have no other origin and
no licence of their own.

## Borders

`npm run data:borders` downloads Natural Earth and writes the file again. It changes five things:

- It keeps only the country code. A territory with no ISO code has `null`, and is drawn like the rest.
- It rounds the coordinates to about 1 km, or 100 m for the smallest shapes, everywhere but in Antarctica, where nobody
  is asked and 10 km is enough.
- It leaves out the points that are on a straight line between their neighbours, which change nothing.
- It follows the United Nations where Natural Earth draws who controls a place: Crimea is in Ukraine (General Assembly
  resolution 68/262), the Golan Heights in Syria (Security Council resolution 497), all of Western Sahara is apart from
  Morocco (it is on the list of Non-Self-Governing Territories) and Somaliland is in Somalia. Northern Cyprus is still
  drawn apart from Cyprus.
- It joins the land of Russia and Fiji that Natural Earth cuts at the 180th meridian, where the game would draw a border.

Territories that are not asked, such as Western Sahara, Kosovo, Taiwan or Greenland, are on the map like the rest.

## Rivers and lakes

`npm run data:rivers` downloads them and writes the file again. It rounds the coordinates to about 1 km, as the borders,
and keeps only the rank of each one, from 1 for the largest rivers. From far away the map draws only the large ones.

## Relief

`npm run data:relief` downloads the shaded relief and writes its pictures again. It needs the `unzip` command and the
Chromium of the browser tests, which writes them as WebP. It changes two things:

- It draws the relief on the flat map's projection, and cuts it in squares of 512 pixels at five sizes, from one picture
  for the whole world to 256. The game asks only for the ones in view, and needs no map server.
- It keeps them grey. The game gives them its own colours when they load, in `src/map/relief.ts`: slopes in the shade are
  darker, slopes in the light are lighter, and the sea and flat land stay as they were.

The source has no more detail than this, so the relief fades away as the player comes closer, before its pixels show.

The rivers and the relief take 2.4 MB in all, and a test fails beyond 5. The game downloads each one only when the player
turns it on.

## Countries

The 195 countries are the 193 members of the United Nations, the Vatican and Palestine: 54 in Africa, 35 in America, 47
in Asia, 45 in Europe and 14 in Oceania. The continents are the regions of the United Nations, except for Cyprus, which
is in Europe.

`npm run data:capitals` reads Wikidata and writes the file again. The coordinates are those of its item for each capital
(property `P625`), rounded to about 10 m. The names are its labels, except where they are not the everyday name or, in
Spanish, the one that the RAE recommends: the script lists them. Two names are exceptions that the owner of the game
chose. Nauru is [Naoero](https://www.un.org/en/about-us/member-states/naoero) in both languages, as the United Nations
calls it since 2026. In Spanish, Eswatini is Esuatini and its capital Mbabane: the RAE prefers Suazilandia and Babane,
and gives Esuatini for those who use the local name. The coordinates of the accepted cities in
`src/data/exceptions.ts` come from Wikidata too, by hand.

A test compares every capital and every accepted city with GeoNames and fails beyond 10 km. `npm run data:geonames`
downloads GeoNames and writes the second source again; it needs the `unzip` command. Never copy a coordinate from one
source to the other: the test would then compare a source with itself.

For four countries the capital in GeoNames is not the city that is asked, so the script picks that city by its number:
Jerusalem and Ramallah, because it gives Israel and Palestine no capital; Sri Jayawardenepura Kotte, because it still has
Colombo; and the old city of Muscat, because its Muscat is the new centre, 19 km away from the place in Wikidata.

## Population

`npm run data:population` downloads the figures of the United Nations and writes the file again. All of them are for the
same day, 1 July 2026. Its estimates end in 2023, so they are its projection, in the medium scenario. They are rounded to
thousands, and to people under 10,000. The card of each country says the year and that the source is the UN.

The United Nations decides what each figure counts: the one of Ukraine includes Crimea, and it gives Kosovo, Hong Kong,
Macao and Taiwan apart from Serbia and China.

## Flags

`npm run data:flags` downloads the flags of the 195 countries, and changes nothing in them. The game only loads the one of
the country that is chosen. They are files and not emoji because Windows draws no emoji flags.

## Extents

`npm run data:extents` reads the borders and the capitals and downloads nothing: run it after changing either. An extent
leaves out what is far from the main land, such as French Guiana, Alaska or the Canary Islands, because with them the
country would be too small on the screen.

## Exceptions

One city is asked for each country. Where the capital needs an explanation, the game shows a note and may accept other
cities. The owner of the game reviews this table, and a test checks that the notes are the ones the game has.

| Country | Asked | Also accepted | Note in English | Note in Spanish | Source |
| --- | --- | --- | --- | --- | --- |
| Benin | Porto-Novo | Cotonou | Porto-Novo is the capital. Cotonou, the seat of government, is also accepted. | Porto Novo es la capital. También se acepta Cotonú, la sede del Gobierno. | [Constitution, article 1](https://www.constituteproject.org/constitution/Benin_1990), [World Factbook](https://theworldfactbook.org/country/benin.html) |
| Bolivia | Sucre | La Paz | Sucre is the capital. La Paz, the seat of government, is also accepted. | Sucre es la capital. También se acepta La Paz, la sede del Gobierno. | [Constitution, article 6](https://www.oas.org/dil/esp/constitucion_bolivia.pdf), [World Factbook](https://theworldfactbook.org/country/bolivia.html) |
| Burundi | Gitega | Bujumbura | Gitega has been the political capital since 2019. Bujumbura, the economic capital, is also accepted. | Guitega es la capital política desde 2019. También se acepta Buyumbura, la capital económica. | [Vote of the National Assembly](https://burundi-eco.com/le-projet-de-loi-fixant-la-capitale-politique-a-gitega-adopte/), [World Factbook](https://theworldfactbook.org/country/burundi.html) |
| Equatorial Guinea | Ciudad de la Paz | Malabo | Ciudad de la Paz has been the capital since January 2026. Malabo, the capital until then, is also accepted. | Ciudad de la Paz es la capital desde enero de 2026. También se acepta Malabo, que lo era hasta entonces. | [Decree-Law 1/2026](https://radiomacuto.org/teodoro-obiang-declara-ciudad-de-la-paz-capital-de-guinea-ecuatorial-por-decreto-ley/) |
| Eswatini | Mbabane | Lobamba | Mbabane is the administrative capital. Lobamba, the seat of the monarchy and of parliament, is also accepted. | Mbabane es la capital administrativa. También se acepta Lobamba, la sede de la monarquía y del Parlamento. | [World Factbook](https://theworldfactbook.org/country/eswatini.html) |
| Israel | Jerusalem | Tel Aviv | Israel names Jerusalem as its capital, but the status of the city is disputed. Tel Aviv, where most embassies are, is also accepted. | Israel considera Jerusalén su capital, pero el estatus de la ciudad está en disputa. También se acepta Tel Aviv, donde está la mayoría de las embajadas. | [Security Council resolution 478](https://www.un.org/unispal/document/auto-insert-187506), [embassies](https://en.wikipedia.org/wiki/List_of_diplomatic_missions_in_Israel) |
| Ivory Coast | Yamoussoukro | Abidjan | Yamoussoukro is the official capital. Abidjan, the economic capital, where most of the government still works, is also accepted. | Yamusukro es la capital oficial. También se acepta Abiyán, la capital económica, donde sigue la mayor parte del Gobierno. | [Law 83-242](https://shs.cairn.info/revue-suds-2024-1-page-147?lang=fr), [World Factbook](https://theworldfactbook.org/country/cote-d-ivoire.html) |
| Malaysia | Kuala Lumpur | Putrajaya | Kuala Lumpur is the capital. Putrajaya, the administrative centre of the government, is also accepted. | Kuala Lumpur es la capital. También se acepta Putrajaya, el centro administrativo del Gobierno. | [Constitution, article 154](https://www.wipo.int/wipolex/en/text/496707), [Putrajaya](https://en.wikipedia.org/wiki/Putrajaya) |
| Montenegro | Podgorica | Cetinje | Podgorica is the capital. Cetinje, the Old Royal Capital, is also accepted. | Podgorica es la capital. También se acepta Cetinje, la antigua capital real. | [Constitution, article 5](https://www.constituteproject.org/constitution/Montenegro_2013?lang=en) |
| Naoero | Yaren | None | Naoero, called Nauru until 2026, has no official capital. Yaren is the district where its parliament and government are. | Naoero, llamado Nauru hasta 2026, no tiene capital oficial. Yaren es el distrito donde están su Parlamento y su Gobierno. | [World Factbook](https://theworldfactbook.org/country/nauru.html) |
| Netherlands | Amsterdam | The Hague | Amsterdam is the capital. The Hague, the seat of government, is also accepted. | Ámsterdam es la capital. También se acepta La Haya, la sede del Gobierno. | [Constitution, article 32](https://en.wikipedia.org/wiki/Capital_of_the_Netherlands) |
| Palestine | Ramallah | East Jerusalem | The Palestinian government is in Ramallah. East Jerusalem, which Palestine claims as its capital, is also accepted: the status of Jerusalem is disputed. | El Gobierno palestino está en Ramala. También se acepta Jerusalén Este, que Palestina reclama como capital: el estatus de Jerusalén está en disputa. | [Basic Law, article 3](https://www.elections.ps/Portals/0/pdf/The_Amended_Basic_Law_2003_EN.pdf), [government](https://en.wikipedia.org/wiki/Government_of_Palestine) |
| South Africa | Pretoria | Cape Town, Bloemfontein | South Africa has three capitals, and all are accepted: Pretoria is the administrative one, Cape Town the legislative one and Bloemfontein the judicial one. | Sudáfrica tiene tres capitales y se aceptan todas: Pretoria es la administrativa, Ciudad del Cabo la legislativa y Bloemfontein la judicial. | [Government of South Africa](https://dirco.gov.za/sweden/south-africa-at-a-glance/) |
| Sri Lanka | Sri Jayawardenepura Kotte | Colombo | Sri Jayawardenepura Kotte is the official capital and the seat of parliament. Colombo, the commercial capital, is also accepted. | Sri Jayawardenepura Kotte es la capital oficial y la sede del Parlamento. También se acepta Colombo, la capital comercial. | [UK factfile](https://assets.publishing.service.gov.uk/media/6512a2ae3d371800146d0b60/Sri_Lanka_Toponymic__Factfile.pdf) |
| Switzerland | Bern | None | Swiss law names Bern the federal city, not the capital. | La ley suiza llama a Berna ciudad federal, no capital. | [Decision of 1848](https://en.wikipedia.org/wiki/Federal_Palace_of_Switzerland) |
| Tanzania | Dodoma | Dar es Salaam | Dodoma is the capital. Dar es Salaam, the former capital and the largest city, is also accepted. | Dodoma es la capital. También se acepta Dar es-Salaam, la antigua capital y la ciudad más grande. | [Act 5 of 2018](https://www.tanzanialaws.com/dodoma-capital-city-declaration-act/) |
| Yemen | Sanaa | Aden | Sanaa is the constitutional capital. Aden, the temporary capital of the internationally recognised government, is also accepted. | Saná es la capital según la Constitución. También se acepta Adén, la capital provisional del Gobierno reconocido internacionalmente. | [UK factfile](https://assets.publishing.service.gov.uk/media/6ab67f40734e2435f202f0e3/Yemen_Toponymic_Factfile.pdf) |
