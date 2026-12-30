export const languages = ["en", "es"] as const;

export type Language = (typeof languages)[number];

/** A text in every language of the game. */
export type Translated = Record<Language, string>;

/** The game's language for a browser's language tag, such as `es-MX`: English unless it is Spanish. */
export function languageFor(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "es" ? "es" : "en";
}
