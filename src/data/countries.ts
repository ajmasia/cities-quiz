import type { Translated } from "../i18n/language";
import data from "./countries.json" with { type: "json" };

export type Continent = "africa" | "america" | "asia" | "europe" | "oceania";

/** What a game can ask for. */
export type Area = Continent | "world";

export const AREAS: readonly Area[] = ["africa", "america", "asia", "europe", "oceania", "world"];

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

/** The 195 countries. docs/data.md says where each field comes from. */
export const countries = data as readonly Country[];

export const countriesOf = (area: Area): readonly Country[] =>
  area === "world" ? countries : countries.filter(({ continent }) => continent === area);
