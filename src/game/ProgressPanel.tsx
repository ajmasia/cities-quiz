import { useEffect, useRef } from "react";

import { AREAS, countriesOf } from "../data/countries";
import { scrollBar } from "../fx/scrollBar";
import type { Messages } from "../i18n/messages";
import { dueCountries, learnedIn, type Day, type Progress } from "./progress";

interface Props {
  text: Messages;
  progress: Progress;
  today: Day;
  /** Whether the browser saves the progress. */
  isKept: boolean;
  onForget: () => void;
  onClose: () => void;
}

/** What the player has learned in each area, what is due, and how to delete it. It is open while it is here. */
export function ProgressPanel({ text, progress, today, isKept, onForget, onClose }: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const question = useRef<HTMLDialogElement>(null);

  useEffect(() => panel.current?.showModal(), []);

  function forget() {
    onForget();
    question.current?.close();
    // The button that asked goes away with the progress.
    heading.current?.focus();
  }

  return (
    <dialog
      ref={panel}
      className="card guide"
      aria-labelledby="progress-title"
      // The question inside closes on its own, and React brings its event here too.
      onClose={(event) => event.target === event.currentTarget && onClose()}
    >
      <div ref={scrollBar} className="scroller">
        <form method="dialog" className="guide-head">
          <h2 ref={heading} id="progress-title" tabIndex={-1}>
            {text.yourProgress}
          </h2>
          <button type="submit" className="icon-button" aria-label={text.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12m0-12L6 18" />
            </svg>
          </button>
        </form>
        {!isKept && <p className="not-kept">{text.notKept}</p>}
        <table className="progress-table">
          <thead>
            <tr>
              <th scope="col">{text.area}</th>
              <th scope="col">{text.learned}</th>
              <th scope="col">{text.dueToday}</th>
            </tr>
          </thead>
          <tbody>
            {AREAS.map((area) => (
              <tr key={area}>
                <th scope="row">{text.areas[area]}</th>
                <td>{text.outOf(learnedIn(progress, area), countriesOf(area).length)}</td>
                <td>{dueCountries(progress, area, today).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>{text.learnedHelp}</p>
        {Object.keys(progress).length > 0 && (
          <button
            type="button"
            className="action action-quiet"
            onClick={() => question.current?.showModal()}
          >
            {text.deleteProgress}
          </button>
        )}
        <dialog ref={question} className="card" aria-labelledby="delete-question">
          <p id="delete-question">{text.deleteQuestion}</p>
          <form method="dialog">
            <button type="submit" className="action">
              {text.keepProgress}
            </button>
            <button type="button" className="action action-quiet" onClick={forget}>
              {text.deleteNow}
            </button>
          </form>
        </dialog>
      </div>
    </dialog>
  );
}
