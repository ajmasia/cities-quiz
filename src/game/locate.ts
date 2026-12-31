import type { City, Country } from "../data/countries";
import { exceptions } from "../data/exceptions";
import type { Distances } from "./distances";

export type Difficulty = "normal" | "easy";

export interface Position {
  latitude: number;
  longitude: number;
}

export interface Guess {
  country: Country;
  pin: Position;
  /** The accepted city that is closest to the pin: the capital, but for the exceptions. */
  nearest: City;
  /** Whole kilometres from the pin to the nearest city: the player sees the number that counts. */
  distance: number;
  /** The kilometres that the guess takes from the budget. */
  cost: number;
  isRight: boolean;
}

export interface Game {
  difficulty: Difficulty;
  distances: Distances;
  questions: readonly Country[];
  guesses: readonly Guess[];
  /** Kilometres left to miss. */
  left: number;
}

export type Outcome = "playing" | "won" | "lost";

export const BUDGET_PER_CAPITAL = 150;

const EARTH_RADIUS = 6371;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Kilometres between two places over the surface of the Earth. */
function distanceBetween(a: Position, b: Position): number {
  const latitude = Math.sin(toRadians(b.latitude - a.latitude) / 2);
  const longitude = Math.sin(toRadians(b.longitude - a.longitude) / 2);

  const chord =
    latitude ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * longitude ** 2;

  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(chord));
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];

  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));

    [result[last], result[other]] = [result[other]!, result[last]!];
  }

  return result;
}

export function newGame(
  countries: readonly Country[],
  amount: number,
  difficulty: Difficulty,
  distances: Distances,
  random: () => number = Math.random,
): Game {
  const questions = shuffled(countries, random).slice(0, amount);

  const left = questions.length * BUDGET_PER_CAPITAL;

  return { difficulty, distances, questions, guesses: [], left };
}

/** The game after the player confirms the pin for the capital that is being asked. */
export function answer(game: Game, pin: Position): Game {
  const country = game.questions[game.guesses.length];

  if (!country || outcomeOf(game) !== "playing") return game;

  const cities = [country.capital, ...(exceptions[country.code]?.accepted ?? [])];

  const nearest = cities.reduce((best, city) =>
    distanceBetween(pin, city) < distanceBetween(pin, best) ? city : best,
  );

  const distance = Math.round(distanceBetween(pin, nearest));
  const { free, most } = game.distances;
  const cost = Math.min(Math.max(distance - free, 0), most);

  return {
    ...game,
    guesses: [...game.guesses, { country, pin, nearest, distance, cost, isRight: cost === 0 }],
    left: Math.max(0, game.left - cost),
  };
}

export function outcomeOf({ questions, guesses, left }: Game): Outcome {
  if (left === 0) return "lost";

  return guesses.length === questions.length ? "won" : "playing";
}
