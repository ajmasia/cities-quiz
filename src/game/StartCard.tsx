import { useEffect, useRef, useState, type ReactNode } from "react";

import { countriesOf } from "../data/countries";
import type { Messages } from "../i18n/messages";
import type { Difficulty } from "./locate";

const SHORT_GAME = 10;
const ALL = countriesOf("europe").length;

interface Props {
  text: Messages;
  /** After a game, the keyboard goes on from here. */
  takesFocus: boolean;
  onPlay: (amount: number, difficulty: Difficulty) => void;
}

export function StartCard({ text, takesFocus, onPlay }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [amount, setAmount] = useState(SHORT_GAME);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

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
        onPlay(amount, difficulty);
      }}
    >
      <Choice legend={text.capitals}>
        {[SHORT_GAME, ALL].map((option) => (
          <Option
            key={option}
            name="amount"
            isChosen={option === amount}
            onChoose={() => setAmount(option)}
          >
            {option === SHORT_GAME ? option : text.allCapitals(option)}
          </Option>
        ))}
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
      <p>{text.rules}</p>
      <button type="submit" className="action">
        {text.play}
      </button>
    </form>
  );
}

function Choice({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

interface OptionProps {
  name: string;
  isChosen: boolean;
  onChoose: () => void;
  children: ReactNode;
}

function Option({ name, isChosen, onChoose, children }: OptionProps) {
  return (
    <label>
      <input type="radio" name={name} checked={isChosen} onChange={onChoose} />
      <span>{children}</span>
    </label>
  );
}
