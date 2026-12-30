import type { Translated } from "../i18n/language";

export type Continent = "africa" | "america" | "asia" | "europe" | "oceania";

export interface City {
  name: Translated;
  longitude: number;
  latitude: number;
}

export interface Country {
  /** ISO 3166-1 alpha-2 code, the same as in the borders of the map. */
  code: string;
  continent: Continent;
  name: Translated;
  /** The one city that is asked. Other accepted cities are in exceptions.ts. */
  capital: City;
}

/** The countries that are asked. docs/data.md says where each field comes from. */
export const countries: readonly Country[] = [
  {
    code: "AD",
    continent: "europe",
    name: { en: "Andorra", es: "Andorra" },
    capital: {
      name: { en: "Andorra la Vella", es: "Andorra la Vieja" },
      longitude: 1.5222,
      latitude: 42.5072,
    },
  },
  {
    code: "AL",
    continent: "europe",
    name: { en: "Albania", es: "Albania" },
    capital: { name: { en: "Tirana", es: "Tirana" }, longitude: 19.8181, latitude: 41.3283 },
  },
  {
    code: "AT",
    continent: "europe",
    name: { en: "Austria", es: "Austria" },
    capital: { name: { en: "Vienna", es: "Viena" }, longitude: 16.3725, latitude: 48.2083 },
  },
  {
    code: "BA",
    continent: "europe",
    name: { en: "Bosnia and Herzegovina", es: "Bosnia y Herzegovina" },
    capital: { name: { en: "Sarajevo", es: "Sarajevo" }, longitude: 18.4131, latitude: 43.8564 },
  },
  {
    code: "BE",
    continent: "europe",
    name: { en: "Belgium", es: "Bélgica" },
    capital: { name: { en: "Brussels", es: "Bruselas" }, longitude: 4.3517, latitude: 50.8467 },
  },
  {
    code: "BG",
    continent: "europe",
    name: { en: "Bulgaria", es: "Bulgaria" },
    capital: { name: { en: "Sofia", es: "Sofía" }, longitude: 23.3217, latitude: 42.6979 },
  },
  {
    code: "BY",
    continent: "europe",
    name: { en: "Belarus", es: "Bielorrusia" },
    capital: { name: { en: "Minsk", es: "Minsk" }, longitude: 27.5618, latitude: 53.9022 },
  },
  {
    code: "CH",
    continent: "europe",
    name: { en: "Switzerland", es: "Suiza" },
    capital: { name: { en: "Bern", es: "Berna" }, longitude: 7.4474, latitude: 46.948 },
  },
  {
    code: "CY",
    continent: "europe",
    name: { en: "Cyprus", es: "Chipre" },
    capital: { name: { en: "Nicosia", es: "Nicosia" }, longitude: 33.365, latitude: 35.1725 },
  },
  {
    code: "CZ",
    continent: "europe",
    name: { en: "Czechia", es: "Chequia" },
    capital: { name: { en: "Prague", es: "Praga" }, longitude: 14.4214, latitude: 50.0875 },
  },
  {
    code: "DE",
    continent: "europe",
    name: { en: "Germany", es: "Alemania" },
    capital: { name: { en: "Berlin", es: "Berlín" }, longitude: 13.3833, latitude: 52.5167 },
  },
  {
    code: "DK",
    continent: "europe",
    name: { en: "Denmark", es: "Dinamarca" },
    capital: {
      name: { en: "Copenhagen", es: "Copenhague" },
      longitude: 12.5689,
      latitude: 55.6761,
    },
  },
  {
    code: "EE",
    continent: "europe",
    name: { en: "Estonia", es: "Estonia" },
    capital: { name: { en: "Tallinn", es: "Tallin" }, longitude: 24.745, latitude: 59.4372 },
  },
  {
    code: "ES",
    continent: "europe",
    name: { en: "Spain", es: "España" },
    capital: { name: { en: "Madrid", es: "Madrid" }, longitude: -3.7033, latitude: 40.4169 },
  },
  {
    code: "FI",
    continent: "europe",
    name: { en: "Finland", es: "Finlandia" },
    capital: { name: { en: "Helsinki", es: "Helsinki" }, longitude: 24.9375, latitude: 60.1708 },
  },
  {
    code: "FR",
    continent: "europe",
    name: { en: "France", es: "Francia" },
    capital: { name: { en: "Paris", es: "París" }, longitude: 2.3522, latitude: 48.8567 },
  },
  {
    code: "GB",
    continent: "europe",
    name: { en: "United Kingdom", es: "Reino Unido" },
    capital: { name: { en: "London", es: "Londres" }, longitude: -0.1275, latitude: 51.5072 },
  },
  {
    code: "GR",
    continent: "europe",
    name: { en: "Greece", es: "Grecia" },
    capital: { name: { en: "Athens", es: "Atenas" }, longitude: 23.7281, latitude: 37.9842 },
  },
  {
    code: "HR",
    continent: "europe",
    name: { en: "Croatia", es: "Croacia" },
    capital: { name: { en: "Zagreb", es: "Zagreb" }, longitude: 15.9772, latitude: 45.8131 },
  },
  {
    code: "HU",
    continent: "europe",
    name: { en: "Hungary", es: "Hungría" },
    capital: { name: { en: "Budapest", es: "Budapest" }, longitude: 19.0408, latitude: 47.4983 },
  },
  {
    code: "IE",
    continent: "europe",
    name: { en: "Ireland", es: "Irlanda" },
    capital: { name: { en: "Dublin", es: "Dublín" }, longitude: -6.2603, latitude: 53.3497 },
  },
  {
    code: "IS",
    continent: "europe",
    name: { en: "Iceland", es: "Islandia" },
    capital: { name: { en: "Reykjavík", es: "Reikiavik" }, longitude: -21.935, latitude: 64.1475 },
  },
  {
    code: "IT",
    continent: "europe",
    name: { en: "Italy", es: "Italia" },
    capital: { name: { en: "Rome", es: "Roma" }, longitude: 12.4828, latitude: 41.8931 },
  },
  {
    code: "LI",
    continent: "europe",
    name: { en: "Liechtenstein", es: "Liechtenstein" },
    capital: { name: { en: "Vaduz", es: "Vaduz" }, longitude: 9.5222, latitude: 47.1406 },
  },
  {
    code: "LT",
    continent: "europe",
    name: { en: "Lithuania", es: "Lituania" },
    capital: { name: { en: "Vilnius", es: "Vilna" }, longitude: 25.28, latitude: 54.6872 },
  },
  {
    code: "LU",
    continent: "europe",
    name: { en: "Luxembourg", es: "Luxemburgo" },
    capital: { name: { en: "Luxembourg", es: "Luxemburgo" }, longitude: 6.13, latitude: 49.6114 },
  },
  {
    code: "LV",
    continent: "europe",
    name: { en: "Latvia", es: "Letonia" },
    capital: { name: { en: "Riga", es: "Riga" }, longitude: 24.1069, latitude: 56.9475 },
  },
  {
    code: "MC",
    continent: "europe",
    name: { en: "Monaco", es: "Mónaco" },
    capital: { name: { en: "Monaco", es: "Mónaco" }, longitude: 7.42, latitude: 43.7311 },
  },
  {
    code: "MD",
    continent: "europe",
    name: { en: "Moldova", es: "Moldavia" },
    capital: { name: { en: "Chișinău", es: "Chisináu" }, longitude: 28.8353, latitude: 47.0228 },
  },
  {
    code: "ME",
    continent: "europe",
    name: { en: "Montenegro", es: "Montenegro" },
    capital: { name: { en: "Podgorica", es: "Podgorica" }, longitude: 19.2628, latitude: 42.4414 },
  },
  {
    code: "MK",
    continent: "europe",
    name: { en: "North Macedonia", es: "Macedonia del Norte" },
    capital: { name: { en: "Skopje", es: "Skopie" }, longitude: 21.4317, latitude: 41.9961 },
  },
  {
    code: "MT",
    continent: "europe",
    name: { en: "Malta", es: "Malta" },
    capital: { name: { en: "Valletta", es: "La Valeta" }, longitude: 14.5125, latitude: 35.8978 },
  },
  {
    code: "NL",
    continent: "europe",
    name: { en: "Netherlands", es: "Países Bajos" },
    capital: { name: { en: "Amsterdam", es: "Ámsterdam" }, longitude: 4.8833, latitude: 52.3667 },
  },
  {
    code: "NO",
    continent: "europe",
    name: { en: "Norway", es: "Noruega" },
    capital: { name: { en: "Oslo", es: "Oslo" }, longitude: 10.7389, latitude: 59.9133 },
  },
  {
    code: "PL",
    continent: "europe",
    name: { en: "Poland", es: "Polonia" },
    capital: { name: { en: "Warsaw", es: "Varsovia" }, longitude: 21.0111, latitude: 52.23 },
  },
  {
    code: "PT",
    continent: "europe",
    name: { en: "Portugal", es: "Portugal" },
    capital: { name: { en: "Lisbon", es: "Lisboa" }, longitude: -9.139, latitude: 38.708 },
  },
  {
    code: "RO",
    continent: "europe",
    name: { en: "Romania", es: "Rumania" },
    capital: { name: { en: "Bucharest", es: "Bucarest" }, longitude: 26.0978, latitude: 44.4134 },
  },
  {
    code: "RS",
    continent: "europe",
    name: { en: "Serbia", es: "Serbia" },
    capital: { name: { en: "Belgrade", es: "Belgrado" }, longitude: 20.4569, latitude: 44.8178 },
  },
  {
    code: "RU",
    continent: "europe",
    name: { en: "Russia", es: "Rusia" },
    capital: { name: { en: "Moscow", es: "Moscú" }, longitude: 37.6175, latitude: 55.7506 },
  },
  {
    code: "SE",
    continent: "europe",
    name: { en: "Sweden", es: "Suecia" },
    capital: { name: { en: "Stockholm", es: "Estocolmo" }, longitude: 18.0686, latitude: 59.3294 },
  },
  {
    code: "SI",
    continent: "europe",
    name: { en: "Slovenia", es: "Eslovenia" },
    capital: { name: { en: "Ljubljana", es: "Liubliana" }, longitude: 14.5061, latitude: 46.0514 },
  },
  {
    code: "SK",
    continent: "europe",
    name: { en: "Slovakia", es: "Eslovaquia" },
    capital: {
      name: { en: "Bratislava", es: "Bratislava" },
      longitude: 17.1093,
      latitude: 48.1517,
    },
  },
  {
    code: "SM",
    continent: "europe",
    name: { en: "San Marino", es: "San Marino" },
    capital: { name: { en: "San Marino", es: "San Marino" }, longitude: 12.4484, latitude: 43.932 },
  },
  {
    code: "UA",
    continent: "europe",
    name: { en: "Ukraine", es: "Ucrania" },
    capital: { name: { en: "Kyiv", es: "Kiev" }, longitude: 30.5236, latitude: 50.45 },
  },
  {
    code: "VA",
    continent: "europe",
    name: { en: "Vatican City", es: "Ciudad del Vaticano" },
    capital: {
      name: { en: "Vatican City", es: "Ciudad del Vaticano" },
      longitude: 12.453,
      latitude: 41.904,
    },
  },
];
