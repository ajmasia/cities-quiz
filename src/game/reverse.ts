import { countriesOf, type Area, type Country } from "../data/countries";
import { exceptions } from "../data/exceptions";
import { distanceBetween, outcomeOfRight, shuffled, type Difficulty, type Outcome } from "./locate";

/** The map marks the capital of a country, and the player chooses its name. */
export interface ReverseQuestion {
  country: Country;
  /** The countries whose capitals are offered, with the right one among them. */
  choices: readonly Country[];
}

export interface ReverseAnswer {
  country: Country;
  chosen: Country;
  isRight: boolean;
}

export interface ReverseGame {
  area: Area;
  difficulty: Difficulty;
  questions: readonly ReverseQuestion[];
  answers: readonly ReverseAnswer[];
}

const WRONG_CHOICES = 3;

/** The wrong choices come from this many capitals, the nearest ones: guessing far ones is too easy. */
const NEAREST = 10;

/** The points of two capitals closer than this, in kilometres, touch even on the closest map. */
const SAME_POINT = 5;

function choicesFor(country: Country, random: () => number): Country[] {
  const { capital, code, continent } = country;
  const accepted = [capital, ...(exceptions[code]?.accepted ?? [])];

  const near = countriesOf(continent)
    .filter((other) => other !== country)
    .map((other) => ({ other, distance: distanceBetween(capital, other.capital) }))
    .toSorted((one, other) => one.distance - other.distance)
    .slice(0, NEAREST)
    .map(({ other }) => other)
    .filter((other) => accepted.every((city) => distanceBetween(city, other.capital) > SAME_POINT));

  return shuffled([country, ...shuffled(near, random).slice(0, WRONG_CHOICES)], random);
}

export function newReverse(
  area: Area,
  amount: number,
  difficulty: Difficulty,
  random: () => number = Math.random,
): ReverseGame {
  const questions = shuffled(countriesOf(area), random)
    .slice(0, amount)
    .map((country) => ({ country, choices: choicesFor(country, random) }));

  return { area, difficulty, questions, answers: [] };
}

/** The game after the player chooses one of the capitals that are offered. */
export function choose(game: ReverseGame, chosen: Country): ReverseGame {
  const question = game.questions[game.answers.length];

  if (!question?.choices.includes(chosen)) return game;

  const { country } = question;

  return { ...game, answers: [...game.answers, { country, chosen, isRight: chosen === country }] };
}

export const rightAnswers = ({ answers }: ReverseGame) =>
  answers.filter(({ isRight }) => isRight).length;

/** Seven of each ten win, and nothing ends the game before its last question. */
export function reverseOutcome(game: ReverseGame): Outcome {
  if (game.answers.length < game.questions.length) return "playing";

  return outcomeOfRight(rightAnswers(game), game.questions.length);
}
