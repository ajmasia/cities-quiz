import { countriesOf, type Area, type Country } from "../data/countries";
import { shuffled } from "./locate";

/** A day of the player's calendar, as a number: the next day is one more. */
export type Day = number;

/** What the game remembers of a capital. */
export interface Memory {
  /** The days with a right answer since the last miss, up to the last step. */
  steps: number;
  /** The last day that took it forward, if any. */
  forward: Day | null;
  /** The day it comes back. */
  due: Day;
  isLearned: boolean;
}

/** What is remembered, by the code of each country. It can have countries that no longer exist. */
export type Progress = Readonly<Record<string, Memory>>;

export interface Answer {
  code: string;
  day: Day;
  isRight: boolean;
  /** Placed on the map, and not chosen from four. */
  isOnMap: boolean;
}

/** The days until a capital comes back: after a miss, and after each right day since then. */
const WAITS = [1, 1, 3, 7, 14, 30] as const;

export const LAST_STEP = WAITS.length - 1;

/** The right days that a capital needs to be learned. */
const LEARNED = 3;

/** The day where the player is. The hours do not count, so a change to summer time takes none away. */
export const dayOf = (date: Date): Day =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** The progress after one more answer. */
export function remember(progress: Progress, { code, day, isRight, isOnMap }: Answer): Progress {
  const last = progress[code];

  if (!isRight) {
    const missed = { steps: 0, forward: last?.forward ?? null, due: day + 1, isLearned: false };

    return { ...progress, [code]: missed };
  }

  const { steps, forward, due, isLearned } = last ?? {
    steps: 0,
    forward: null,
    due: day,
    isLearned: false,
  };

  // A trip to the west can repeat a day. Any later one comes from a clock that was wrong.
  const hasCounted = forward === day || forward === day + 1;
  const next = hasCounted ? steps : Math.min(steps + 1, LAST_STEP);

  return {
    ...progress,
    [code]: {
      steps: next,
      forward: hasCounted ? forward : day,
      due: hasCounted ? due : day + WAITS[next]!,
      isLearned: isLearned || (isOnMap && next >= LEARNED),
    },
  };
}

/** The day a capital comes back. One further than any wait comes from a clock that was wrong: it is today. */
const dueDay = ({ steps, due }: Memory, today: Day): Day =>
  due > today + WAITS[steps]! + 1 ? today : due;

const memoriesOf = (progress: Progress, area: Area) =>
  countriesOf(area).flatMap((country) => {
    const memory = progress[country.code];

    return memory ? [{ country, memory }] : [];
  });

/** The capitals to review, the most overdue first. The ones of the same day come in any order. */
export const dueCountries = (
  progress: Progress,
  area: Area,
  today: Day,
  random: () => number = Math.random,
): Country[] =>
  shuffled(memoriesOf(progress, area), random)
    .map(({ country, memory }) => ({ country, due: dueDay(memory, today) }))
    .filter(({ due }) => due <= today)
    .toSorted((one, other) => one.due - other.due)
    .map(({ country }) => country);

/** The first day after today when a capital comes back, if the player has any. */
export function nextDay(progress: Progress, area: Area, today: Day): Day | undefined {
  const days = memoriesOf(progress, area)
    .map(({ memory }) => dueDay(memory, today))
    .filter((due) => due > today);

  return days.length > 0 ? Math.min(...days) : undefined;
}

export const learnedIn = (progress: Progress, area: Area): number =>
  memoriesOf(progress, area).filter(({ memory }) => memory.isLearned).length;
