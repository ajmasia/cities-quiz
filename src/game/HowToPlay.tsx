import type { Ref } from "react";

import type { Area } from "../data/countries";
import { scrollBar } from "../fx/scrollBar";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { Choice, Option } from "./Choice";
import { DEFAULT_DISTANCES, FREE_OPTIONS, MOST_OPTIONS, type Distances } from "./distances";
import { FAR, heatColors, NEAR } from "./heat";
import { budgetPerCapital } from "./locate";
import { rulesOf } from "./rules";
import type { Way } from "./StartCard";

interface Props {
  ref: Ref<HTMLDialogElement>;
  /** Reverse has rules of its own and no distances, and Review has no kilometres to lose. */
  way: Way;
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
export function HowToPlay({ ref, way, text, ...rest }: Props) {
  return (
    <dialog ref={ref} className="card guide" aria-labelledby="guide-title">
      <div ref={scrollBar} className="scroller">
        <form method="dialog" className="guide-head">
          <h2 id="guide-title">{text.howToPlay}</h2>
          <button type="submit" className="icon-button" aria-label={text.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12m0-12L6 18" />
            </svg>
          </button>
        </form>
        {way === "reverse" ? (
          <ReverseGuide text={text} />
        ) : (
          <LocateGuide text={text} isReview={way === "review"} {...rest} />
        )}
      </div>
    </dialog>
  );
}

type Row = readonly [string, string];

function Colors({ rows }: { rows: readonly Row[] }) {
  return (
    <ul className="guide-colors">
      {rows.map(([color, meaning]) => (
        <li key={color}>
          <i style={{ background: color }} />
          {meaning}
        </li>
      ))}
    </ul>
  );
}

function Keys({ rows }: { rows: readonly Row[] }) {
  return (
    <dl>
      {rows.map(([key, meaning]) => (
        <div key={key}>
          <dt>
            <kbd>{key}</kbd>
          </dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReverseGuide({ text }: { text: Messages }) {
  return (
    <>
      <p>{text.reverseGoal}</p>
      <h3>{text.reverseMap}</h3>
      <p>{text.reverseMapHelp}</p>
      <h3>{text.colors}</h3>
      <p>{text.reverseColorsHelp}</p>
      <Colors
        rows={[
          [heatColors.right, text.reverseColorRight],
          [heatColors.lost, text.reverseColorWrong],
        ]}
      />
      <h3>{text.keys}</h3>
      <Keys
        rows={[
          [text.keyNumbers, text.keyNumbersHelp],
          [text.keyTab, text.keyTabHelp],
          [text.keyArrows, text.keyArrowsReverseHelp],
          ["+ −", text.keyZoomReverseHelp],
        ]}
      />
    </>
  );
}

type LocateProps = Omit<Props, "ref" | "way"> & { isReview: boolean };

/** The rules of Locate and the ones of Review, which is played the same way. */
function LocateGuide({
  text,
  isReview,
  language,
  area,
  distances,
  playing,
  onChange,
}: LocateProps) {
  const inWords = (kilometres: number) => kilometres.toLocaleString(language);
  const current = playing ?? distances;

  const rules = (of: Distances) =>
    isReview ? text.reviewDistance(inWords(of.free)) : rulesOf(text, language, of);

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
    <>
      <p>{isReview ? text.reviewGoal : text.goal(inWords(budgetPerCapital(area)))}</p>
      {isReview && (
        <>
          <h3>{text.reviewWhen}</h3>
          <p>{text.reviewWhenHelp}</p>
          <p>{text.learnedHelp}</p>
        </>
      )}
      <h3>{text.pinTitle}</h3>
      <p>{text.pinHelp}</p>
      <h3>{text.kilometres}</h3>
      <p>{rules(current)}</p>
      <h3>{text.colors}</h3>
      <p>{text.colorsHelp}</p>
      <Colors rows={colors} />
      <h3>{text.keys}</h3>
      <Keys rows={keys} />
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
      {!isReview && (
        <>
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
        </>
      )}
      {playing && (
        <p>
          <strong>{text.nextGame}</strong> {rules(distances)}
        </p>
      )}
      {!isReview && (
        <button
          type="button"
          className="action action-quiet"
          onClick={() => onChange(DEFAULT_DISTANCES)}
        >
          {text.resetDistances(inWords(DEFAULT_DISTANCES.free), inWords(DEFAULT_DISTANCES.most))}
        </button>
      )}
    </>
  );
}
