import { useEffect, useState } from "react";

import { countries } from "./data/countries";
import { AnswerPanel } from "./game/AnswerPanel";
import { answer, newGame, outcomeOf, type Game, type Position } from "./game/locate";
import { QuestionBar } from "./game/QuestionBar";
import { ResultCard } from "./game/ResultCard";
import { StartCard } from "./game/StartCard";
import { languageFor } from "./i18n/language";
import { LanguagePicker } from "./i18n/LanguagePicker";
import { messages } from "./i18n/messages";
import logo from "./logo.svg";
import { EuropeMap } from "./map/EuropeMap";
import { SoundButton } from "./sound/SoundButton";
import { useSound } from "./sound/useSound";

/** What the player is looking at. */
type Screen = "start" | "question" | "answer" | "result";

export function App() {
  const [language, setLanguage] = useState(() => languageFor(navigator.language));
  const [screen, setScreen] = useState<Screen>("start");
  const [game, setGame] = useState<Game>();
  const [pin, setPin] = useState<Position>();
  const sound = useSound();
  const text = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function ask(nextGame: Game) {
    setGame(nextGame);
    setPin(undefined);
    setScreen("question");
  }

  function placePin(nextPin: Position, isAiming: boolean) {
    setPin(nextPin);

    if (!isAiming) sound.play("pin");
  }

  function confirm() {
    if (!game || !pin) return;

    const nextGame = answer(game, pin);
    const outcome = outcomeOf(nextGame);

    if (outcome !== "playing") sound.play(outcome);
    else sound.play(nextGame.guesses.at(-1)?.isRight ? "right" : "wrong");

    setGame(nextGame);
    setScreen("answer");
  }

  const isPlaying = game && (screen === "question" || screen === "answer");
  const guess = screen === "answer" ? game?.guesses.at(-1) : undefined;

  const soundButton = <SoundButton label={text.sound} isOn={sound.isOn} onToggle={sound.toggle} />;

  return (
    <main className={isPlaying ? "page page-playing" : "page"}>
      {isPlaying ? (
        <QuestionBar
          text={text}
          language={language}
          game={game}
          current={game.guesses.length - (guess ? 1 : 0)}
          onLeave={() => setScreen("start")}
        >
          {soundButton}
        </QuestionBar>
      ) : (
        <header>
          <div className="brand">
            <img src={logo} alt="" />
            <h1>Cities Quiz</h1>
          </div>
          <p>{text.tagline}</p>
          <div className="settings">
            <LanguagePicker label={text.language} language={language} onChange={setLanguage} />
            {soundButton}
          </div>
        </header>
      )}
      <EuropeMap
        text={text}
        game={
          isPlaying
            ? { pin, answer: guess?.country.capital, onPin: placePin, onConfirm: confirm }
            : undefined
        }
      >
        {screen === "start" && (
          <StartCard
            text={text}
            takesFocus={game !== undefined}
            onPlay={(amount, difficulty) => ask(newGame(countries, amount, difficulty))}
          />
        )}
        {screen === "result" && game && (
          <ResultCard
            text={text}
            language={language}
            game={game}
            onPlayAgain={() => setScreen("start")}
          />
        )}
      </EuropeMap>
      {screen === "question" && (
        <div className="panel">
          <p>{pin ? text.adjustPin : text.placePin}</p>
          <button type="button" className="action" disabled={!pin} onClick={confirm}>
            {text.confirm}
          </button>
        </div>
      )}
      {guess && game && (
        <AnswerPanel
          text={text}
          language={language}
          guess={guess}
          isLast={outcomeOf(game) !== "playing"}
          onNext={() => (outcomeOf(game) === "playing" ? ask(game) : setScreen("result"))}
        />
      )}
      {!isPlaying && (
        <footer>
          {text.borders} <a href="https://www.naturalearthdata.com/">Natural Earth</a>
        </footer>
      )}
    </main>
  );
}
