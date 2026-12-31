import { expect, test } from "vitest";

import { countriesOf } from "../data/countries";
import {
  dayOf,
  dueCountries,
  learnedIn,
  nextDay,
  remember,
  type Answer,
  type Progress,
} from "./progress";

const TODAY = dayOf(new Date(2026, 11, 31));

/** What is remembered of France after these answers, each one some days after today. */
const after = (...answers: [day: number, isRight: boolean, isOnMap?: boolean][]) =>
  answers.reduce<Progress>(
    (progress, [day, isRight, isOnMap = true]) =>
      remember(progress, { code: "FR", day: TODAY + day, isRight, isOnMap }),
    {},
  );

const isDue = (progress: Progress, day: number) =>
  dueCountries(progress, "europe", TODAY + day).length === 1;

/** The days until France comes back, from the day of its last answer. */
function waitOf(progress: Progress, day: number): number {
  let wait = 0;

  while (!isDue(progress, day + wait)) wait += 1;

  return wait;
}

test("a miss comes back the next day, and each right day takes it further", () => {
  const answers: [number, boolean][] = [[0, false]];
  const waits = [waitOf(after(...answers), 0)];
  let day = 0;

  for (let times = 0; times < 6; times += 1) {
    day += waits.at(-1)!;
    answers.push([day, true]);
    waits.push(waitOf(after(...answers), day));
  }

  expect(waits).toEqual([1, 1, 3, 7, 14, 30, 30]);

  answers.push([day, false]);
  expect(waitOf(after(...answers), day)).toBe(1);
});

test("a capital goes forward one step a day at most", () => {
  expect(after([0, true], [0, true, false], [0, true])).toEqual(after([0, true]));
  // Right, missed and right again on one day: that day has already counted.
  expect(after([0, true], [0, false], [0, true])).toEqual(after([0, true], [0, false]));
  expect(waitOf(after([0, false], [0, true], [1, true]), 1)).toBe(3);
});

test("a capital is learned after three right days, the last one on the map", () => {
  const learned = (progress: Progress) => learnedIn(progress, "europe");

  expect(learned(after([0, true], [1, true]))).toBe(0);
  expect(learned(after([0, true], [0, true], [1, true]))).toBe(0);
  expect(learned(after([0, true, false], [1, true, false], [2, true]))).toBe(1);

  // From Reverse it stays one short, until the next one on the map.
  const reversed = [
    [0, true],
    [1, true],
    [2, true, false],
  ] as [number, boolean, boolean?][];

  expect(learned(after(...reversed))).toBe(0);
  expect(learned(after(...reversed, [3, true, false]))).toBe(0);
  expect(learned(after(...reversed, [3, true]))).toBe(1);

  // Reverse does not take it away, and a miss does.
  expect(learned(after([0, true], [1, true], [2, true], [3, true, false]))).toBe(1);
  expect(learned(after([0, true], [1, true], [2, true], [3, false, false]))).toBe(0);
  expect(learned(after([0, true], [1, true], [2, false], [3, true]))).toBe(0);
});

test("the most overdue come first, only from the area, and the next day is known", () => {
  const answers: Answer[] = [
    { code: "FR", day: TODAY - 1, isRight: false, isOnMap: true },
    { code: "ES", day: TODAY - 9, isRight: false, isOnMap: true },
    { code: "IT", day: TODAY - 4, isRight: false, isOnMap: true },
    { code: "DE", day: TODAY, isRight: false, isOnMap: true },
    { code: "JP", day: TODAY - 20, isRight: false, isOnMap: true },
    // It is no longer in the data.
    { code: "ZZ", day: TODAY - 30, isRight: false, isOnMap: true },
  ];

  const progress = answers.reduce<Progress>(remember, {});
  const codes = (area: "europe" | "world") =>
    dueCountries(progress, area, TODAY).map(({ code }) => code);

  expect(codes("europe")).toEqual(["ES", "IT", "FR"]);
  expect(codes("world")).toEqual(["JP", "ES", "IT", "FR"]);
  expect(nextDay(progress, "europe", TODAY)).toBe(TODAY + 1);
  expect(nextDay(progress, "africa", TODAY)).toBeUndefined();
});

test("capitals due on the same day are not always asked in the same order", () => {
  const progress = countriesOf("europe").reduce<Progress>(
    (all, { code }) => remember(all, { code, day: TODAY, isRight: false, isOnMap: true }),
    {},
  );

  const orders = Array.from({ length: 5 }, () =>
    dueCountries(progress, "europe", TODAY + 1)
      .map(({ code }) => code)
      .join(),
  );

  expect(new Set(orders).size).toBeGreaterThan(1);
});

test("a day is the one of the calendar, whatever the hour or the change to summer time", () => {
  // In Spain and in the United States, one of these days has 23 hours.
  for (const [month, date] of [
    [2, 29],
    [2, 8],
    [9, 25],
  ] as const) {
    const day = dayOf(new Date(2026, month, date, 0, 1));

    expect(dayOf(new Date(2026, month, date, 23, 59))).toBe(day);
    expect(dayOf(new Date(2026, month, date + 1, 0, 1))).toBe(day + 1);
  }
});

test("a trip to the west repeats a day, and it does not count twice", () => {
  const progress = after([1, true]);

  expect(after([1, true], [0, true])).toEqual(progress);
  expect(isDue(progress, 0)).toBe(false);
});

test("a clock that was far ahead does not hold a capital back", () => {
  const progress = after([400, true]);

  expect(isDue(progress, 0)).toBe(true);
  expect(waitOf(after([400, true], [0, true]), 0)).toBe(3);
});
