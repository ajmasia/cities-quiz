import { useEffect, useRef } from "react";

import { exceptions } from "../data/exceptions";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import type { Guess } from "./locate";

interface Props {
  text: Messages;
  language: Language;
  guess: Guess;
  isLast: boolean;
  onNext: () => void;
}

/** What the player sees once the pin is confirmed. */
export function AnswerPanel({ text, language, guess, isLast, onNext }: Props) {
  const next = useRef<HTMLButtonElement>(null);
  const { country, nearest, distance, isRight } = guess;

  useEffect(() => next.current?.focus(), []);

  return (
    <div className="panel">
      <output>
        <strong>
          {isRight ? text.right : text.wrong} {country.capital.name[language]},{" "}
          {country.name[language]}
        </strong>
        <span>{text.distance(distance.toLocaleString(language), nearest.name[language])}</span>
        {exceptions[country.code] && <span>{exceptions[country.code]!.note[language]}</span>}
      </output>
      <button
        ref={next}
        type="button"
        className="action"
        // Holding the key that confirmed the pin does not skip the answer.
        onKeyDown={(event) => event.repeat && event.preventDefault()}
        onClick={onNext}
      >
        {isLast ? text.seeResult : text.next}
      </button>
    </div>
  );
}
