import { expect, test } from "vitest";

import { countries, countriesOf } from "../data/countries";
import { DEFAULT_DISTANCES } from "./distances";
import { answer, newGame, newReview, outcomeOf, type Game, type Position } from "./locate";

const country = (code: string) => countries.find((candidate) => candidate.code === code)!;

const gameOf = (codes: string[], distances = DEFAULT_DISTANCES): Game => ({
  ...newGame("europe", codes.length, "normal", distances),
  questions: codes.map(country),
});

const at = ({ latitude, longitude }: Position, kilometresNorth = 0): Position => ({
  latitude: latitude + kilometresNorth / 111.195,
  longitude,
});

test.each([
  ["africa", 10, 3000],
  ["america", 35, 10_500],
  ["asia", 47, 14_100],
  ["europe", 45, 6750],
  ["oceania", 14, 4200],
  ["world", 195, 58_500],
] as const)("a game of %s asks %i of its capitals once each, with %i km", (area, amount, left) => {
  const game = newGame(area, amount, "normal", DEFAULT_DISTANCES);

  expect(new Set(game.questions).size).toBe(amount);
  expect(countriesOf(area)).toEqual(expect.arrayContaining([...game.questions]));
  expect(game.left).toBe(left);
});

test.each([-179.5, 180.5, 540.5])("a pin at %f is near Fiji, by the short way", (longitude) => {
  const { capital } = country("FJ");
  const guess = answer(gameOf(["FJ"]), { ...capital, longitude }).guesses[0];

  expect(guess?.distance).toBeCloseTo(218, -1);
  expect(guess?.pin.longitude).toBe(180.5);
});

test.each([
  [50, 50, 500, true, 0],
  [51, 50, 500, false, 1],
  [550, 50, 500, false, 500],
  [900, 50, 500, false, 500],
  [50, 25, 250, false, 25],
  [900, 25, 250, false, 250],
  [150, 150, Infinity, true, 0],
  [1400, 150, Infinity, false, 1250],
])("%i km away, with %i free and %i at most: right is %s, and it takes %i", (...row) => {
  const [distance, free, most, isRight, cost] = row;
  const tenTimes = Array.from({ length: 10 }, () => "FR");
  const game = answer(gameOf(tenTimes, { free, most }), at(country("FR").capital, distance));

  expect(game.guesses[0]).toMatchObject({ distance, isRight, cost });
  expect(game.left).toBe(1500 - cost);
});

test("an accepted city counts as the capital", () => {
  const game = answer(gameOf(["NL"]), { latitude: 52.08, longitude: 4.31 });

  expect(game.guesses[0]).toMatchObject({ distance: 0, isRight: true });
  expect(game.guesses[0]?.nearest.name.en).toBe("The Hague");
});

test("the player wins by finishing with kilometres left", () => {
  let game = gameOf(["FR", "FR"]);

  expect(outcomeOf(game)).toBe("playing");
  game = answer(game, at(country("FR").capital, 349));
  expect(outcomeOf(game)).toBe("playing");
  game = answer(game, country("FR").capital);
  expect(outcomeOf(game)).toBe("won");
  expect(game.left).toBe(1);
});

test("reaching exactly zero loses, on the last capital too", () => {
  const game = answer(gameOf(["FR"]), at(country("FR").capital, 200));

  expect(game.left).toBe(0);
  expect(outcomeOf(game)).toBe("lost");
});

test.each([
  [7, "won"],
  [6, "lost"],
] as const)("a review takes no kilometres, and %i right of 10 is %s", (right, outcome) => {
  const questions = countriesOf("europe").slice(0, 10);
  let game = newReview("europe", questions, { free: 100, most: 250 });

  for (const [index, { capital }] of questions.entries()) {
    expect(outcomeOf(game)).toBe("playing");
    game = answer(game, at(capital, index < right ? 90 : 2000));
  }

  expect(outcomeOf(game)).toBe(outcome);
  expect(game.left).toBeUndefined();
  expect(game.guesses.at(-1)).toMatchObject({ cost: 0, isRight: false });
});
