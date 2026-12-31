import { useEffect, useRef, useState } from "react";

import { AREAS, countriesOf, type Area } from "../data/countries";
import type { Messages } from "../i18n/messages";
import { Choice, Option } from "./Choice";
import type { Difficulty } from "./locate";

const SHORT_GAME = 10;

/** What the player can do with the map. */
export type Way = "locate" | "explore" | "reverse";

const WAYS: readonly Way[] = ["locate", "explore", "reverse"];

interface Props {
  text: Messages;
  rules: string;
  way: Way;
  onWay: (way: Way) => void;
  area: Area;
  onArea: (area: Area) => void;
  /** After a game or the button to enter, the keyboard goes on from here. */
  takesFocus: boolean;
  onPlay: (amount: number, difficulty: Difficulty) => void;
  onExplore: () => void;
  onHelp: () => void;
}

export function StartCard({
  text,
  rules,
  way,
  onWay,
  area,
  onArea,
  takesFocus,
  onPlay,
  onExplore,
  onHelp,
}: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [isShort, setIsShort] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  const all = countriesOf(area).length;

  const hint =
    way === "reverse" ? (`${difficulty}ReverseHint` as const) : (`${difficulty}Hint` as const);

  useEffect(() => {
    if (takesFocus) form.current?.focus();
  }, [takesFocus]);

  return (
    <form
      ref={form}
      tabIndex={-1}
      aria-label={text.newGame}
      className="card start-card"
      onSubmit={(event) => {
        event.preventDefault();

        if (way === "explore") onExplore();
        else onPlay(isShort ? SHORT_GAME : all, difficulty);
      }}
    >
      <Choice legend={text.way}>
        {WAYS.map((option) => (
          <Option key={option} name="way" isChosen={option === way} onChoose={() => onWay(option)}>
            {text[option]}
          </Option>
        ))}
      </Choice>
      <Choice legend={text.area}>
        {AREAS.map((option) => (
          <Option
            key={option}
            name="area"
            isChosen={option === area}
            onChoose={() => onArea(option)}
          >
            {text.areas[option]}
          </Option>
        ))}
      </Choice>
      {way === "explore" ? (
        <p>{text.exploreHint}</p>
      ) : (
        <>
          <Choice legend={text.capitals}>
            <Option name="amount" isChosen={isShort} onChoose={() => setIsShort(true)}>
              {SHORT_GAME}
            </Option>
            <Option name="amount" isChosen={!isShort} onChoose={() => setIsShort(false)}>
              {text.allCapitals(all)}
            </Option>
          </Choice>
          <Choice legend={text.difficulty}>
            {(["normal", "easy"] as const).map((option) => (
              <Option
                key={option}
                name="difficulty"
                isChosen={option === difficulty}
                onChoose={() => setDifficulty(option)}
              >
                {text[option]}
              </Option>
            ))}
          </Choice>
          <p>{text[hint]}</p>
          <p>{way === "reverse" ? text.reverseRules : rules}</p>
        </>
      )}
      <div className="start-actions">
        <button type="button" className="action action-quiet" onClick={onHelp}>
          {text.howToPlay}
        </button>
        <button type="submit" className="action">
          {way === "explore" ? text.explore : text.play}
        </button>
      </div>
    </form>
  );
}
