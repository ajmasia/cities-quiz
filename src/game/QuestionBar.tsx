import { useRef, type ReactNode } from "react";

import type { Country } from "../data/countries";
import { useCounted } from "../fx/motion";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import type { Difficulty } from "./locate";

interface Props {
  text: Messages;
  language: Language;
  /** What is asked about the capital on screen. */
  question: string;
  country: Country;
  difficulty: Difficulty;
  /** The place in the game of the capital on screen, from zero. */
  current: number;
  total: number;
  /** How the game goes: the kilometres left of the ones at the start, or the right answers. */
  tally: { left: number; budget: number } | { right: number };
  /** Whether the answers given are saved, so that leaving does not lose them. */
  isKept: boolean;
  onLeave: () => void;
  onHelp: () => void;
  /** What goes beside the button to leave. */
  children: ReactNode;
}

export function QuestionBar({
  text,
  language,
  question,
  country,
  difficulty,
  current,
  total,
  tally,
  isKept,
  onLeave,
  onHelp,
  children,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = useCounted("left" in tally ? tally.left : 0);

  return (
    <header className="question">
      <div className="question-status">
        <span>{text.progress(current + 1, total)}</span>
        <span>
          {"left" in tally ? text.left(shown.toLocaleString(language)) : text.tally(tally.right)}
        </span>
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
      {"left" in tally && <progress aria-hidden="true" value={shown} max={tally.budget} />}
      <h1 id="question" aria-live="polite">
        {question}
        {difficulty === "easy" && <small>{country.name[language]}</small>}
      </h1>
      <dialog ref={dialog} className="card" aria-labelledby="leave-question">
        <p id="leave-question">{isKept ? text.leaveQuestion : text.leaveUnkept}</p>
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
