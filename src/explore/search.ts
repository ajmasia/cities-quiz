import type { Country } from "../data/countries";
import type { Language } from "../i18n/language";

/** A text as it is compared: with no accents, capital letters or signs, which are hard to type. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{M}\p{Lm}'’.,]/gu, "")
    .replace(/[\s-]+/g, " ")
    .trim()
    .toLowerCase();

/** The countries in the order of the alphabet of a language. */
export const inOrder = (countries: readonly Country[], language: Language): Country[] =>
  countries.toSorted((one, other) =>
    one.name[language].localeCompare(other.name[language], language),
  );

/**
 * The countries with this text in their name or in the one of their capital. The ones that start with
 * it go first, so that Guinea comes before Equatorial Guinea.
 */
export function search(
  countries: readonly Country[],
  query: string,
  language: Language,
): readonly Country[] {
  const wanted = plain(query);

  const namesOf = ({ name, capital }: Country) =>
    [name[language], capital.name[language]].map((text) => plain(text));

  const found = countries.filter((country) =>
    namesOf(country).some((name) => name.includes(wanted)),
  );
  const isFirst = (country: Country) => namesOf(country).some((name) => name.startsWith(wanted));

  return [...found.filter(isFirst), ...found.filter((country) => !isFirst(country))];
}
