import { useEffect, useRef } from "react";

import type { Country } from "../data/countries";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { heatColors } from "./heat";
import type { ReverseAnswer, ReverseQuestion } from "./reverse";
import { useDoubleTap } from "./useDoubleTap";

interface Props {
  text: Messages;
  language: Language;
  question: ReverseQuestion;
  /** The answer, once the player has chosen. */
  answer?: ReverseAnswer | undefined;
  onChoose?: (country: Country) => void;
}

/** The four capitals of a question. The numbers of the keyboard choose them from anywhere. */
export function Choices({ text, language, question, answer, onChoose }: Props) {
  const group = useRef<HTMLFieldSetElement>(null);
  const isDoubleTap = useDoubleTap();
  const { choices, country } = question;
  const isAsking = onChoose !== undefined;

  // Not on the first choice: a key that is held would press it.
  useEffect(() => {
    if (isAsking) group.current?.focus();
  }, [isAsking]);

  useEffect(() => {
    if (!onChoose) return;

    const press = (event: KeyboardEvent) => {
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;

      // How to play, the question to leave or the layers of the map are over the game.
      const isCovered = document.querySelector("dialog[open], :popover-open") !== null;

      if (event.repeat || hasModifier || isCovered) return;

      const chosen = choices[Number(event.key) - 1];

      if (chosen) onChoose(chosen);
    };

    window.addEventListener("keydown", press);

    return () => window.removeEventListener("keydown", press);
  }, [choices, onChoose]);

  /** What a choice was, once the player has answered. */
  function resultOf(choice: Country) {
    if (!answer) return undefined;

    if (choice === country) return { label: text.rightChoice, color: heatColors.right };

    return choice === answer.chosen
      ? { label: text.wrongChoice, color: heatColors.lost }
      : undefined;
  }

  return (
    <fieldset ref={group} tabIndex={-1} aria-labelledby="question" className="choices">
      {choices.map((choice, index) => {
        const result = resultOf(choice);

        return (
          <button
            key={choice.code}
            type="button"
            aria-keyshortcuts={String(index + 1)}
            disabled={answer !== undefined}
            style={result && { background: result.color }}
            className={result && "choice-marked"}
            onKeyDown={(event) => event.repeat && event.preventDefault()}
            onClick={(event) => !isDoubleTap(event) && onChoose?.(choice)}
          >
            <kbd aria-hidden="true">{index + 1}</kbd>
            <span>
              {choice.capital.name[language]}
              {result && <small>{result.label}</small>}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
