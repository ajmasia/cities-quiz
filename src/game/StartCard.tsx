import { useEffect, useRef, useState } from "react";

import { AREAS, countriesOf, type Area } from "../data/countries";
import type { Messages } from "../i18n/messages";
import { Choice, Option } from "./Choice";
import type { Difficulty } from "./locate";

const SHORT_GAME = 10;

interface Props {
  text: Messages;
  rules: string;
  area: Area;
  onArea: (area: Area) => void;
  /** After a game, the keyboard goes on from here. */
  takesFocus: boolean;
  onPlay: (amount: number, difficulty: Difficulty) => void;
  onHelp: () => void;
}

export function StartCard({ text, rules, area, onArea, takesFocus, onPlay, onHelp }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [isShort, setIsShort] = useState(true);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  const all = countriesOf(area).length;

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
        onPlay(isShort ? SHORT_GAME : all, difficulty);
      }}
    >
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
      <p>{text[`${difficulty}Hint`]}</p>
      <p>{rules}</p>
      <div className="start-actions">
        <button type="button" className="action action-quiet" onClick={onHelp}>
          {text.howToPlay}
        </button>
        <button type="submit" className="action">
          {text.play}
        </button>
      </div>
    </form>
  );
}
