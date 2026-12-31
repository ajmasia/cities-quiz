import { countriesOf, type Area, type City, type Country } from "../data/countries";
import { exceptions } from "../data/exceptions";
import type { Distances } from "./distances";

export type Difficulty = "normal" | "easy";

export interface Position {
  latitude: number;
  longitude: number;
}

export interface Guess {
  country: Country;
  /** Where the player put it, in the same turn round the world as the capital: beyond 180 if it takes. */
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
  area: Area;
  difficulty: Difficulty;
  distances: Distances;
  questions: readonly Country[];
  guesses: readonly Guess[];
  /** Kilometres left to miss. Review has none. */
  left: number | undefined;
}

export type Outcome = "playing" | "won" | "lost";

/** The kilometres to miss for each capital. Europe is small, and its capitals are close together. */
export const budgetPerCapital = (area: Area) => (area === "europe" ? 150 : 300);

/** The same longitude, in the turn round the world that is nearest to another one. */
const longitudeNear = (longitude: number, other: number) =>
  longitude - 360 * Math.round((longitude - other) / 360);

const EARTH_RADIUS = 6371;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Kilometres between two places over the surface of the Earth. */
export function distanceBetween(a: Position, b: Position): number {
  const latitude = Math.sin(toRadians(b.latitude - a.latitude) / 2);
  const longitude = Math.sin(toRadians(b.longitude - a.longitude) / 2);

  const chord =
    latitude ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * longitude ** 2;

  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(chord));
}

export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];

  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));

    [result[last], result[other]] = [result[other]!, result[last]!];
  }

  return result;
}

export function newGame(
  area: Area,
  amount: number,
  difficulty: Difficulty,
  distances: Distances,
  random: () => number = Math.random,
): Game {
  const questions = shuffled(countriesOf(area), random).slice(0, amount);

  const left = questions.length * budgetPerCapital(area);

  return { area, difficulty, distances, questions, guesses: [], left };
}

/** A game with these capitals, in this order, and no kilometres to lose. */
export const newReview = (
  area: Area,
  questions: readonly Country[],
  distances: Distances,
): Game => ({ area, difficulty: "normal", distances, questions, guesses: [], left: undefined });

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
  const cost = game.left === undefined ? 0 : Math.min(Math.max(distance - free, 0), most);

  const longitude = longitudeNear(pin.longitude, country.capital.longitude);

  return {
    ...game,
    guesses: [
      ...game.guesses,
      { country, pin: { ...pin, longitude }, nearest, distance, cost, isRight: distance <= free },
    ],
    left: game.left === undefined ? undefined : Math.max(0, game.left - cost),
  };
}

/** With no kilometres, seven of each ten win. */
export const outcomeOfRight = (right: number, total: number): Outcome =>
  right * 10 >= total * 7 ? "won" : "lost";

export const rightGuesses = ({ guesses }: Game) => guesses.filter(({ isRight }) => isRight).length;

export function outcomeOf(game: Game): Outcome {
  const { questions, guesses, left } = game;

  if (left === 0) return "lost";

  if (guesses.length < questions.length) return "playing";

  return left === undefined ? outcomeOfRight(rightGuesses(game), questions.length) : "won";
}
