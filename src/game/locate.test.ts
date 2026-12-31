import { expect, test } from "vitest";

import { countries } from "../data/countries";
import { DEFAULT_DISTANCES } from "./distances";
import { answer, newGame, outcomeOf, type Game, type Position } from "./locate";

const country = (code: string) => countries.find((candidate) => candidate.code === code)!;

const gameOf = (codes: string[], distances = DEFAULT_DISTANCES): Game =>
  newGame(codes.map(country), codes.length, "normal", distances, () => 0);

const at = ({ latitude, longitude }: Position, kilometresNorth = 0): Position => ({
  latitude: latitude + kilometresNorth / 111.195,
  longitude,
});

test.each([10, 45])("a game of %i asks that many capitals and repeats none", (amount) => {
  const { questions, left } = newGame(countries, amount, "normal", DEFAULT_DISTANCES);

  expect(new Set(questions.map(({ code }) => code)).size).toBe(amount);
  expect(left).toBe(amount * 150);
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
