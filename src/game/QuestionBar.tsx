import { useRef, type ReactNode } from "react";

import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { BUDGET_PER_CAPITAL, type Game } from "./locate";

interface Props {
  text: Messages;
  language: Language;
  game: Game;
  /** The place in the game of the capital on screen, from zero. */
  current: number;
  onLeave: () => void;
  /** What goes beside the button to leave. */
  children: ReactNode;
}

export function QuestionBar({ text, language, game, current, onLeave, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { questions, difficulty, left } = game;
  const country = questions[current]!;

  return (
    <header className="question">
      <div className="question-status">
        <span>{text.progress(current + 1, questions.length)}</span>
        <span>{text.left(left.toLocaleString(language))}</span>
        <div>
          {children}
          <button type="button" onClick={() => dialog.current?.showModal()}>
            {text.leave}
          </button>
        </div>
      </div>
      <progress aria-hidden="true" value={left} max={questions.length * BUDGET_PER_CAPITAL} />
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
