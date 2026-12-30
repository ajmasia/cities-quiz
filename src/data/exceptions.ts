import type { Translated } from "../i18n/language";
import type { City } from "./countries";

export interface CapitalException {
  /** Cities that count as right besides the capital that is asked. */
  accepted: readonly City[];
  note: Translated;
}

/**
 * The countries whose capital needs an explanation, by country code. The owner of the game reviews
 * this table: change it together with the one in docs/data.md.
 */
export const exceptions: Readonly<Record<string, CapitalException>> = {
  CH: {
    accepted: [],
    note: {
      en: "Swiss law names Bern the federal city, not the capital.",
      es: "La ley suiza llama a Berna ciudad federal, no capital.",
    },
  },
  ME: {
    accepted: [{ name: { en: "Cetinje", es: "Cetinje" }, longitude: 18.9247, latitude: 42.3894 }],
    note: {
      en: "Podgorica is the capital. Cetinje, the Old Royal Capital, is also accepted.",
      es: "Podgorica es la capital. También se acepta Cetinje, la antigua capital real.",
    },
  },
  NL: {
    accepted: [{ name: { en: "The Hague", es: "La Haya" }, longitude: 4.31, latitude: 52.08 }],
    note: {
      en: "Amsterdam is the capital. The Hague, the seat of government, is also accepted.",
      es: "Ámsterdam es la capital. También se acepta La Haya, la sede del Gobierno.",
    },
  },
};
