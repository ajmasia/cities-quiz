import { useEffect, useRef, type ReactNode } from "react";

import type { Country } from "../data/countries";
import { exceptions } from "../data/exceptions";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { useDoubleTap } from "./useDoubleTap";

interface Props {
  text: Messages;
  language: Language;
  country: Country;
  isRight: boolean;
  isLast: boolean;
  onNext: () => void;
  /** What goes over the answer. */
  choices?: ReactNode;
  /** What the answer cost. */
  children?: ReactNode;
}

/** What the player sees once the question is answered. */
export function AnswerPanel({
  text,
  language,
  country,
  isRight,
  isLast,
  onNext,
  choices,
  children,
}: Props) {
  const next = useRef<HTMLButtonElement>(null);
  const isDoubleTap = useDoubleTap();
  const exception = exceptions[country.code];

  useEffect(() => next.current?.focus(), []);

  return (
    <div className={choices ? "panel panel-choices panel-answered" : "panel"}>
      {choices}
      <output id="answer">
        <strong>
          {isRight ? text.right : text.wrong} {country.capital.name[language]},{" "}
          {country.name[language]}
        </strong>
        {children && <span>{children}</span>}
        {exception && <span>{exception.note[language]}</span>}
      </output>
      <button
        ref={next}
        type="button"
        className="action"
        aria-describedby="answer"
        // Holding the key that answered does not skip the answer.
        onKeyDown={(event) => event.repeat && event.preventDefault()}
        onClick={(event) => !isDoubleTap(event) && onNext()}
      >
        {isLast ? text.seeResult : text.next}
      </button>
    </div>
  );
}
