import { useRef, type ReactNode } from "react";

import { useCounted } from "../fx/motion";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { budgetPerCapital, type Game } from "./locate";

interface Props {
  text: Messages;
  language: Language;
  game: Game;
  /** The place in the game of the capital on screen, from zero. */
  current: number;
  onLeave: () => void;
  onHelp: () => void;
  /** What goes beside the button to leave. */
  children: ReactNode;
}

export function QuestionBar({ text, language, game, current, onLeave, onHelp, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { area, questions, difficulty, left } = game;
  const country = questions[current]!;
  const shown = useCounted(left);

  return (
    <header className="question">
      <div className="question-status">
        <span>{text.progress(current + 1, questions.length)}</span>
        <span>{text.left(shown.toLocaleString(language))}</span>
        <div>
          {children}
          <button
            type="button"
            className="icon-button"
            aria-label={text.howToPlay}
            onClick={onHelp}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8.5 9a3.5 3.5 0 1 1 5.5 2.9c-1.3.9-2 1.6-2 3.1m0 3.5v.01" />
            </svg>
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={text.leave}
            onClick={() => dialog.current?.showModal()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12m0-12L6 18" />
            </svg>
          </button>
        </div>
      </div>
      <progress aria-hidden="true" value={shown} max={questions.length * budgetPerCapital(area)} />
      <h1 aria-live="polite">
        {text.question(country.capital.name[language])}
        {difficulty === "easy" && <small>{country.name[language]}</small>}
      </h1>
      <dialog ref={dialog} className="card" aria-labelledby="leave-question">
        <p id="leave-question">{text.leaveQuestion}</p>
        <form method="dialog">
          <button type="submit" className="action">
            {text.stay}
          </button>
          <button type="button" className="action action-quiet" onClick={onLeave}>
            {text.leave}
          </button>
        </form>
      </dialog>
    </header>
  );
}
