import { useEffect, useRef, type MouseEvent } from "react";

import { exceptions } from "../data/exceptions";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import type { Guess } from "./locate";

/** A second tap that comes sooner, in milliseconds, belongs to the one that confirmed the pin. */
const DOUBLE_TAP = 400;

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
  const { country, nearest, distance, cost, isRight } = guess;

  const shownAt = useRef(0);

  useEffect(() => {
    shownAt.current = performance.now();
    next.current?.focus();
  }, []);

  function goOn({ detail }: MouseEvent) {
    // The keyboard clicks with no detail, and it has its own guard.
    const isDoubleTap = detail > 0 && performance.now() - shownAt.current < DOUBLE_TAP;

    if (!isDoubleTap) onNext();
  }

  return (
    <div className="panel">
      <output id="answer">
        <strong>
          {isRight ? text.right : text.wrong} {country.capital.name[language]},{" "}
          {country.name[language]}
        </strong>
        <span>
          {text.distance(distance.toLocaleString(language), nearest.name[language])}{" "}
          {cost > 0 && text.cost(cost.toLocaleString(language))}
        </span>
        {exceptions[country.code] && <span>{exceptions[country.code]!.note[language]}</span>}
      </output>
      <button
        ref={next}
        type="button"
        className="action"
        aria-describedby="answer"
        // Holding the key that confirmed the pin does not skip the answer.
        onKeyDown={(event) => event.repeat && event.preventDefault()}
        onClick={goOn}
      >
        {isLast ? text.seeResult : text.next}
      </button>
    </div>
  );
}
