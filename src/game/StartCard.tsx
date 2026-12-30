import { useState, type ReactNode } from "react";

import { countries } from "../data/countries";
import type { Messages } from "../i18n/messages";
import type { Difficulty } from "./locate";

const SHORT_GAME = 10;

interface Props {
  text: Messages;
  onPlay: (amount: number, difficulty: Difficulty) => void;
}

export function StartCard({ text, onPlay }: Props) {
  const [amount, setAmount] = useState(SHORT_GAME);
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");

  return (
    <form
      className="card start-card"
      onSubmit={(event) => {
        event.preventDefault();
        onPlay(amount, difficulty);
      }}
    >
      <Choice legend={text.capitals}>
        {[SHORT_GAME, countries.length].map((option) => (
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
