import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import type { Distances } from "./distances";

/** What a guess costs with these distances, in words. */
export function rulesOf(text: Messages, language: Language, { free, most }: Distances): string {
  const nearest = free.toLocaleString(language);

  return most === Infinity
    ? text.rulesNoLimit(nearest)
    : text.rules(nearest, most.toLocaleString(language));
}
