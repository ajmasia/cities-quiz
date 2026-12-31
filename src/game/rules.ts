import type { Area } from "../data/countries";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import type { Distances } from "./distances";
import { dueCountries, nextDay, type Day, type Progress } from "./progress";

/** The most capitals that a review asks. */
export const REVIEW_SIZE = 10;

/** What a guess costs with these distances, in words. */
export function rulesOf(text: Messages, language: Language, { free, most }: Distances): string {
  const nearest = free.toLocaleString(language);

  return most === Infinity
    ? text.rulesNoLimit(nearest)
    : text.rules(nearest, most.toLocaleString(language));
}

/** What there is to review in an area, in words, and whether a review can start. */
export function reviewOf(
  text: Messages,
  language: Language,
  { progress, area, today }: { progress: Progress; area: Area; today: Day },
): { hint: string; canStart: boolean } {
  const due = dueCountries(progress, area, today).length;

  if (due > 0) {
    const hint = due > REVIEW_SIZE ? text.reviewMany(due, REVIEW_SIZE) : text.reviewDue(due);

    return { hint, canStart: true };
  }

  const next = nextDay(progress, area, today);

  if (next === undefined) return { hint: text.reviewEmpty, canStart: false };

  // A day is counted from midnight in UTC: see dayOf.
  const date = new Date(next * 86_400_000).toLocaleDateString(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  const day = next === today + 1 ? text.tomorrow : text.onDay(date);

  return { hint: text.reviewLater(day), canStart: false };
}
