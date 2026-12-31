import { useEffect, useRef, useState } from "react";

import type { Area, Country } from "./data/countries";
import { Explore } from "./explore/Explore";
import { Confetti } from "./fx/Confetti";
import { Loader } from "./fx/Loader";
import { AnswerPanel } from "./game/AnswerPanel";
import { heat } from "./game/heat";
import { HowToPlay } from "./game/HowToPlay";
import { answer, newGame, outcomeOf, type Game, type Position } from "./game/locate";
import { QuestionBar } from "./game/QuestionBar";
import { ResultCard } from "./game/ResultCard";
import { rulesOf } from "./game/rules";
import { StartCard, type Way } from "./game/StartCard";
import { useDistances } from "./game/useDistances";
import { languageFor } from "./i18n/language";
import { LanguagePicker } from "./i18n/LanguagePicker";
import { messages } from "./i18n/messages";
import logo from "./logo-white.svg";
import { WorldMap, type MapState } from "./map/WorldMap";
import { SoundButton } from "./sound/SoundButton";
import { useBackground } from "./sound/useBackground";
import { useSound } from "./sound/useSound";
import { Sources } from "./Sources";

/** What the player is looking at. */
type Screen = "start" | "explore" | "question" | "answer" | "result";

export function App() {
  const [language, setLanguage] = useState(() => languageFor(navigator.language));
  const [screen, setScreen] = useState<Screen>("start");
  const [way, setWay] = useState<Way>("locate");
  const [area, setArea] = useState<Area>("europe");
  /** The country whose card is open, while the player explores. */
  const [chosen, setChosen] = useState<Country>();
  const [hasLeftStart, setHasLeftStart] = useState(false);
  const [game, setGame] = useState<Game>();
  const [pin, setPin] = useState<Position>();
  const [distances, setDistances] = useDistances();
  const guide = useRef<HTMLDialogElement>(null);
  const sound = useSound();
  const [mapState, setMapState] = useState<MapState>("loading");
  const [isOpen, setIsOpen] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const text = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function ask(nextGame: Game) {
    setGame(nextGame);
    setPin(undefined);
    setHasLeftStart(true);
    setScreen("question");
  }

  function explore() {
    sound.play("launch");
    setChosen(undefined);
    setHasLeftStart(true);
    setScreen("explore");
  }

  function placePin(nextPin: Position, isAiming: boolean) {
    setPin(nextPin);

    if (!isAiming) sound.play("pin");
  }

  function confirm() {
    if (!game || !pin) return;

    const nextGame = answer(game, pin);
    const outcome = outcomeOf(nextGame);
    const guess = nextGame.guesses.at(-1);

    if (outcome !== "playing") sound.play(outcome);
    else sound.play(guess?.isRight ? "right" : "wrong");

    setGame(nextGame);
    setPin(guess?.pin);
    setScreen("answer");
  }

  const isPlaying = game && (screen === "question" || screen === "answer");
  const guess = screen === "answer" ? game?.guesses.at(-1) : undefined;

  const outcome = screen === "result" && game ? outcomeOf(game) : "playing";
  const ending = outcome === "playing" ? undefined : outcome;

  const hasSound = sound.isOn && mapState !== "failed";

  useBackground(isOpen && screen === "start" ? "start" : ending, hasSound);

  function openGuide() {
    guide.current?.showModal();
    // The last time it may have been left at its end.
    guide.current?.scrollTo(0, 0);
  }

  const soundButton = <SoundButton label={text.sound} isOn={sound.isOn} onToggle={sound.toggle} />;

  return (
    <main className={isOpen ? "page" : "page page-closed"}>
      {isPlaying ? (
        <QuestionBar
          text={text}
          language={language}
          game={game}
          current={game.guesses.length - (guess ? 1 : 0)}
          onLeave={() => setScreen("start")}
          onHelp={openGuide}
        >
          {soundButton}
        </QuestionBar>
      ) : (
        screen === "start" && (
          <header className="title">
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
        )
      )}
      {screen === "explore" && (
        <Explore
          text={text}
          language={language}
          area={area}
          chosen={chosen}
          onChoose={setChosen}
          onLeave={() => setScreen("start")}
        >
          {soundButton}
        </Explore>
      )}
      <WorldMap
        text={text}
        isOpen={isOpen}
        onState={setMapState}
        game={
          isPlaying
            ? {
                area: game.area,
                marks: game.guesses.map((made) => ({
                  code: made.country.code,
                  color: heat(made),
                })),
                pin,
                answer: guess?.country.capital,
                onPin: placePin,
                onConfirm: confirm,
              }
            : undefined
        }
        explore={screen === "explore" ? { area, chosen, onChoose: setChosen } : undefined}
      >
        {screen === "start" && (
          <StartCard
            text={text}
            rules={rulesOf(text, language, distances)}
            way={way}
            onWay={setWay}
            area={area}
            onArea={setArea}
            onHelp={openGuide}
            takesFocus={hasLeftStart || hasEntered}
            onPlay={(amount, difficulty) => {
              sound.play("launch");
              ask(newGame(area, amount, difficulty, distances));
            }}
            onExplore={explore}
          />
        )}
        {ending === "won" && <Confetti />}
        {screen === "result" && game && (
          <ResultCard
            text={text}
            language={language}
            game={game}
            onPlayAgain={() => setScreen("start")}
          />
        )}
      </WorldMap>
      {screen === "question" && (
        <div className={game?.guesses.length === 0 ? "panel panel-first" : "panel"}>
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
      {screen === "start" && <Sources text={text} />}
      <HowToPlay
        ref={guide}
        text={text}
        language={language}
        area={isPlaying ? game.area : area}
        distances={distances}
        playing={isPlaying ? game.distances : undefined}
        onChange={setDistances}
      />
      <Loader
        isDone={mapState !== "loading"}
        hasSound={hasSound}
        label={text.mapLoading}
        enterLabel={text.enter}
        onClear={(hasPressed) => {
          setIsOpen(true);
          setHasEntered(hasPressed);
        }}
      />
    </main>
  );
}
