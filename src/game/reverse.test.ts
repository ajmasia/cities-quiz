import { expect, test } from "vitest";

import { countries, countriesOf } from "../data/countries";
import { distanceBetween } from "./locate";
import { choose, newReverse, reverseOutcome, type ReverseGame } from "./reverse";

const country = (code: string) => countries.find((candidate) => candidate.code === code)!;

/** Every wrong choice that a country can get, from many games. */
function wrongOf(code: string): Set<string> {
  const wrong = new Set<string>();

  for (let times = 0; times < 60; times += 1) {
    const { questions } = newReverse("world", 195, "normal");
    const { choices } = questions.find((question) => question.country.code === code)!;

    for (const choice of choices) if (choice.code !== code) wrong.add(choice.code);
  }

  return wrong;
}

/** A game where the first `right` answers of `total` are right. */
function played(right: number, total: number): ReverseGame {
  let game = newReverse("europe", total, "normal");

  for (const [index, { country: asked, choices }] of game.questions.entries()) {
    game = choose(game, index < right ? asked : choices.find((choice) => choice !== asked)!);
  }

  return game;
}

test.each([
  ["oceania", 10, 10],
  ["europe", 45, 45],
  ["world", 195, 195],
] as const)("a game of %s asks %i capitals once each, with four choices", (area, amount, total) => {
  const { questions } = newReverse(area, amount, "normal");

  expect(new Set(questions.map((question) => question.country)).size).toBe(total);

  for (const { country: asked, choices } of questions) {
    const others = countriesOf(asked.continent)
      .filter((other) => other !== asked)
      .toSorted(
        (one, other) =>
          distanceBetween(asked.capital, one.capital) -
          distanceBetween(asked.capital, other.capital),
      )
      .slice(0, 10);

    expect(new Set(choices).size).toBe(4);
    expect(choices).toContain(asked);
    expect([asked, ...others]).toEqual(expect.arrayContaining([...choices]));
  }
});

test("the same chance makes the same game, and the right choice changes its place", () => {
  const chance = () => 0.3;

  expect(newReverse("asia", 10, "easy", chance)).toEqual(newReverse("asia", 10, "easy", chance));

  const { questions } = newReverse("world", 195, "normal");
  const places = questions.map(({ country: asked, choices }) => choices.indexOf(asked));

  expect(new Set(places)).toEqual(new Set([0, 1, 2, 3]));
});

test("no wrong choice is on the same point of the map", () => {
  // East Jerusalem is also accepted for Palestine, and Rome is around the Vatican.
  expect(wrongOf("PS")).not.toContain("IL");
  expect(wrongOf("VA")).not.toContain("IT");
  expect(wrongOf("IT")).not.toContain("VA");
  // The river between these two can be seen.
  expect(wrongOf("CD")).toContain("CG");
});

test("a game keeps what was chosen, and only takes one of the four", () => {
  const game = newReverse("europe", 2, "normal");
  const [first] = game.questions;
  const wrong = first!.choices.find((choice) => choice !== first!.country)!;

  expect(choose(game, country("JP"))).toBe(game);
  expect(choose(game, wrong).answers).toEqual([
    { country: first!.country, chosen: wrong, isRight: false },
  ]);
  expect(reverseOutcome(choose(game, wrong))).toBe("playing");
});

test.each([
  [7, 10, "won"],
  [6, 10, "lost"],
  [32, 45, "won"],
  [31, 45, "lost"],
] as const)("%i right of %i is %s", (right, total, outcome) => {
  const game = played(right, total);

  expect(reverseOutcome(game)).toBe(outcome);
  expect(choose(game, game.questions[0]!.country)).toBe(game);
});
