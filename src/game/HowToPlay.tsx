import type { Ref } from "react";

import type { Area } from "../data/countries";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { Choice, Option } from "./Choice";
import { DEFAULT_DISTANCES, FREE_OPTIONS, MOST_OPTIONS, type Distances } from "./distances";
import { FAR, heatColors, NEAR } from "./heat";
import { budgetPerCapital } from "./locate";
import { rulesOf } from "./rules";

interface Props {
  ref: Ref<HTMLDialogElement>;
  text: Messages;
  language: Language;
  /** The area of the game on screen, or the one chosen for the next. */
  area: Area;
  /** The ones for the next game. */
  distances: Distances;
  /** The ones of the game on screen, which do not change. */
  playing: Distances | undefined;
  onChange: (distances: Distances) => void;
}

/** How the game is played, and the distances that the player can choose. */
export function HowToPlay({ ref, text, language, area, distances, playing, onChange }: Props) {
  const inWords = (kilometres: number) => kilometres.toLocaleString(language);
  const current = playing ?? distances;

  const colors = [
    [heatColors.right, text.colorRight(inWords(current.free))],
    [heatColors.near, text.colorNear(inWords(NEAR))],
    [heatColors.far, text.colorFar(inWords(FAR))],
    [heatColors.lost, text.colorLost(inWords(FAR))],
  ] as const;

  const keys = [
    [text.keyArrows, text.keyArrowsHelp],
    ["+ −", text.keyZoomHelp],
    [text.keyEnter, text.keyEnterHelp],
  ] as const;

  return (
    <dialog ref={ref} className="card guide" aria-labelledby="guide-title">
      <form method="dialog" className="guide-head">
        <h2 id="guide-title">{text.howToPlay}</h2>
        <button type="submit" className="icon-button" aria-label={text.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12m0-12L6 18" />
          </svg>
        </button>
      </form>
      <p>{text.goal(inWords(budgetPerCapital(area)))}</p>
      <h3>{text.pinTitle}</h3>
      <p>{text.pinHelp}</p>
      <h3>{text.kilometres}</h3>
      <p>{rulesOf(text, language, current)}</p>
      <h3>{text.colors}</h3>
      <p>{text.colorsHelp}</p>
      <ul className="guide-colors">
        {colors.map(([color, meaning]) => (
          <li key={color}>
            <i style={{ background: color }} />
            {meaning}
          </li>
        ))}
      </ul>
      <h3>{text.keys}</h3>
      <dl>
        {keys.map(([key, meaning]) => (
          <div key={key}>
            <dt>
              <kbd>{key}</kbd>
            </dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
      <h2 className="guide-part">{text.distances}</h2>
      <Choice legend={text.free}>
        {FREE_OPTIONS.map((free) => (
          <Option
            key={free}
            name="free"
            isChosen={free === distances.free}
            onChoose={() => onChange({ ...distances, free })}
          >
            {text.kilometresOf(inWords(free))}
          </Option>
        ))}
      </Choice>
      <Choice legend={text.most}>
        {MOST_OPTIONS.map((most) => (
          <Option
            key={most}
            name="most"
            isChosen={most === distances.most}
            onChoose={() => onChange({ ...distances, most })}
          >
            {most === Infinity ? text.noLimit : text.kilometresOf(inWords(most))}
          </Option>
        ))}
      </Choice>
      <p>{text.noLimitWarning}</p>
      {playing && (
        <p>
          <strong>{text.nextGame}</strong> {rulesOf(text, language, distances)}
        </p>
      )}
      <button
        type="button"
        className="action action-quiet"
        onClick={() => onChange(DEFAULT_DISTANCES)}
      >
        {text.resetDistances(inWords(DEFAULT_DISTANCES.free), inWords(DEFAULT_DISTANCES.most))}
      </button>
    </dialog>
  );
}
