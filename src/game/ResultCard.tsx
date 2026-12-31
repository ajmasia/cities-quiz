import { useEffect, useRef } from "react";

import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { outcomeOf, type Game } from "./locate";

interface Props {
  text: Messages;
  language: Language;
  game: Game;
  onPlayAgain: () => void;
}

export function ResultCard({ text, language, game, onPlayAgain }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const missed = game.guesses.filter(({ isRight }) => !isRight);

  useEffect(() => title.current?.focus(), []);

  return (
    <section className="card result-card">
      <h2 ref={title} tabIndex={-1}>
        {outcomeOf(game) === "won" ? text.won : text.lost}
      </h2>
      <p>{text.score(game.guesses.length - missed.length, game.questions.length)}</p>
      <p>{text.left(game.left.toLocaleString(language))}</p>
      {missed.length > 0 && (
        <>
          <h3 id="missed">{text.missed}</h3>
          {/* It scrolls, and not every browser lets the keyboard reach it by itself. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <ul tabIndex={0} aria-labelledby="missed">
            {missed.map(({ country, distance }) => (
              <li key={country.code}>
                <span>
                  {country.capital.name[language]}, {country.name[language]}
                </span>
                <span>{distance.toLocaleString(language)} km</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="action" onClick={onPlayAgain}>
        {text.playAgain}
      </button>
    </section>
  );
}
