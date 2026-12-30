import { expect, test } from "vitest";

import { countries } from "../data/countries";
import { answer, newGame, outcomeOf, type Game, type Position } from "./locate";

const country = (code: string) => countries.find((candidate) => candidate.code === code)!;

const gameOf = (codes: string[], difficulty: Game["difficulty"] = "normal"): Game =>
  newGame(codes.map(country), codes.length, difficulty, () => 0);

const at = ({ latitude, longitude }: Position, kilometresNorth = 0): Position => ({
  latitude: latitude + kilometresNorth / 111.195,
  longitude,
});

test.each([10, 45])("a game of %i asks that many capitals and repeats none", (amount) => {
  const { questions, left } = newGame(countries, amount, "normal");

  expect(new Set(questions.map(({ code }) => code)).size).toBe(amount);
  expect(left).toBe(amount * 150);
});

test.each([
  ["normal", 50, true, 150],
  ["normal", 51, false, 99],
  ["easy", 149, true, 150],
  ["easy", 151, false, 0],
] as const)("in %s, %i km away is right: %s", (difficulty, distance, isRight, left) => {
  const game = answer(gameOf(["FR"], difficulty), at(country("FR").capital, distance));

  expect(game.guesses[0]).toMatchObject({ distance, isRight });
  expect(game.left).toBe(left);
});

test("an accepted city counts as the capital", () => {
  const game = answer(gameOf(["NL"]), { latitude: 52.08, longitude: 4.31 });

  expect(game.guesses[0]).toMatchObject({ distance: 0, isRight: true });
  expect(game.guesses[0]?.nearest.name.en).toBe("The Hague");
});

test("the player wins by finishing with kilometres left", () => {
  let game = gameOf(["FR", "FR"]);

  expect(outcomeOf(game)).toBe("playing");
  game = answer(game, at(country("FR").capital, 299));
  expect(outcomeOf(game)).toBe("playing");
  game = answer(game, country("FR").capital);
  expect(outcomeOf(game)).toBe("won");
  expect(game.left).toBe(1);
});

test("reaching exactly zero loses, on the last capital too", () => {
  const game = answer(gameOf(["FR"]), at(country("FR").capital, 150));

  expect(game.left).toBe(0);
  expect(outcomeOf(game)).toBe("lost");
});
