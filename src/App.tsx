import { useEffect, useRef, useState } from "react";

import type { Area, Country } from "./data/countries";
import { Explore } from "./explore/Explore";
import { Confetti } from "./fx/Confetti";
import { Loader } from "./fx/Loader";
import { AnswerPanel } from "./game/AnswerPanel";
import { Choices } from "./game/Choices";
import { heat, heatColors } from "./game/heat";
import { HowToPlay } from "./game/HowToPlay";
import {
  answer,
  budgetPerCapital,
  newGame,
  newReview,
  outcomeOf,
  rightGuesses,
  type Game,
  type Position,
} from "./game/locate";
import { dueCountries } from "./game/progress";
import { ProgressPanel } from "./game/ProgressPanel";
import { QuestionBar } from "./game/QuestionBar";
import { ResultCard } from "./game/ResultCard";
import { choose, newReverse, reverseOutcome, rightAnswers, type ReverseGame } from "./game/reverse";
import { REVIEW_SIZE, reviewOf, rulesOf } from "./game/rules";
import { StartCard, type Way } from "./game/StartCard";
import { useDistances } from "./game/useDistances";
import { useProgress } from "./game/useProgress";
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
  /** The game of Locate or the one of Reverse: starting one ends the other. */
  const [game, setGame] = useState<Game>();
  const [reverse, setReverse] = useState<ReverseGame>();
  const [hasLanded, setHasLanded] = useState(false);
  const [pin, setPin] = useState<Position>();
  const [distances, setDistances] = useDistances();
  const progress = useProgress();
  const guide = useRef<HTMLDialogElement>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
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
    setReverse(undefined);
    setPin(undefined);
    setHasLeftStart(true);
    setScreen("question");
  }

  function askReverse(nextGame: ReverseGame) {
    setReverse(nextGame);
    setGame(undefined);
    setPin(undefined);
    setHasLeftStart(true);
    setScreen("question");
  }

  /** The day may have changed during a game, or with the start in view. */
  function openStart() {
    progress.readDay();
    setScreen("start");
  }

  function review() {
    const due = dueCountries(progress.progress, area, progress.readDay());

    if (due.length === 0) return;

    sound.play("launch");
    ask(newReview(area, due.slice(0, REVIEW_SIZE), distances));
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

    if (guess) progress.record(guess.country, guess.isRight, true);
  }

  function chooseCapital(country: Country) {
    // During the flight the map has no point yet.
    if (!reverse || !hasLanded) return;

    const nextGame = choose(reverse, country);
    const outcome = reverseOutcome(nextGame);
    const made = nextGame.answers.at(-1);

    if (outcome !== "playing") sound.play(outcome);
    else sound.play(made?.isRight ? "right" : "wrong");

    setReverse(nextGame);
    setScreen("answer");

    if (made) progress.record(made.country, made.isRight, false);
  }

  const isAsking = screen === "question" || screen === "answer";
  const located = isAsking ? game : undefined;
  const reversed = isAsking ? reverse : undefined;
  const guess = screen === "answer" ? game?.guesses.at(-1) : undefined;
  const choice = screen === "answer" ? reverse?.answers.at(-1) : undefined;
  /** The question of Reverse on screen, that stays there with its answer. */
  const current = reversed ? reversed.answers.length - (choice ? 1 : 0) : 0;
  const question = reversed?.questions[current];

  const lastOutcome = (game && outcomeOf(game)) ?? (reverse && reverseOutcome(reverse));
  const outcome = (screen === "result" && lastOutcome) || "playing";
  const ending = outcome === "playing" ? undefined : outcome;

  const hasSound = sound.isOn && mapState !== "failed";

  useBackground(isOpen && screen === "start" ? "start" : ending, hasSound);

  /** What the bar at the top says of the question on screen. */
  function barOf() {
    if (located) {
      const { area: asked, questions, difficulty, guesses, left } = located;
      const place = guesses.length - (guess ? 1 : 0);
      const country = questions[place]!;

      return {
        question: text.question(country.capital.name[language]),
        country,
        difficulty,
        current: place,
        total: questions.length,
        tally:
          left === undefined
            ? { right: rightGuesses(located) }
            : { left, budget: questions.length * budgetPerCapital(asked) },
      };
    }

    if (reversed && question) {
      return {
        question: text.reverseQuestion,
        country: question.country,
        difficulty: reversed.difficulty,
        current,
        total: reversed.questions.length,
        tally: { right: rightAnswers(reversed) },
      };
    }

    return undefined;
  }

  const bar = barOf();

  function openGuide() {
    guide.current?.showModal();
    // The last time it may have been left at its end.
    guide.current?.querySelector(".scroller")?.scrollTo(0, 0);
  }

  function openProgress() {
    progress.readDay();
    setIsProgressOpen(true);
  }

  /** The way to play that is on screen, or the one chosen for the next game. */
  function wayOnScreen(): Way {
    if (reversed) return "reverse";

    if (located) return located.left === undefined ? "review" : "locate";

    return way;
  }

  const soundButton = <SoundButton label={text.sound} isOn={sound.isOn} onToggle={sound.toggle} />;

  return (
    <main className={isOpen ? "page" : "page page-closed"}>
      {bar && (
        <QuestionBar
          text={text}
          language={language}
          {...bar}
          isKept={progress.isKept}
          onLeave={openStart}
          onHelp={openGuide}
        >
          {soundButton}
        </QuestionBar>
      )}
      {screen === "start" && (
        <header className="title">
          <div className="brand">
            <img src={logo} alt="" />
            <h1>Cities Quiz</h1>
          </div>
          <p>{text.tagline}</p>
          <div className="settings">
            <LanguagePicker label={text.language} language={language} onChange={setLanguage} />
            {soundButton}
            <button type="button" className="progress-button" onClick={openProgress}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 20v-6m7 6V4m7 16V9" />
              </svg>
              <span>{text.yourProgress}</span>
            </button>
          </div>
        </header>
      )}
      {screen === "explore" && (
        <Explore
          text={text}
          language={language}
          area={area}
          chosen={chosen}
          onChoose={setChosen}
          onLeave={openStart}
        >
          {soundButton}
        </Explore>
      )}
      <WorldMap
        text={text}
        isOpen={isOpen}
        onState={setMapState}
        game={
          located
            ? {
                area: located.area,
                marks: located.guesses.map((made) => ({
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
        reverse={
          reversed && question
            ? {
                area: reversed.area,
                asked: question.country,
                isAnswered: choice !== undefined,
                marks: reversed.answers.map(({ country, isRight }) => ({
                  code: country.code,
                  color: isRight ? heatColors.right : heatColors.lost,
                })),
              }
            : undefined
        }
        onFlight={setHasLanded}
      >
        {screen === "start" && (
          <StartCard
            text={text}
            rules={rulesOf(text, language, distances)}
            review={reviewOf(text, language, { ...progress, area })}
            isKept={progress.isKept}
            way={way}
            onWay={(next) => {
              progress.readDay();
              setWay(next);
            }}
            area={area}
            onArea={(next) => {
              progress.readDay();
              setArea(next);
            }}
            onHelp={openGuide}
            takesFocus={hasLeftStart || hasEntered}
            onPlay={(amount, difficulty) => {
              sound.play("launch");

              if (way === "reverse") askReverse(newReverse(area, amount, difficulty));
              else ask(newGame(area, amount, difficulty, distances));
            }}
            onExplore={explore}
            onReview={review}
          />
        )}
        {ending === "won" && <Confetti />}
        {screen === "result" && game && (
          <ResultCard
            text={text}
            language={language}
            title={
              ending === "won" ? text.won : text[game.left === undefined ? "reverseLost" : "lost"]
            }
            right={rightGuesses(game)}
            total={game.questions.length}
            left={game.left}
            missed={game.guesses.filter(({ isRight }) => !isRight)}
            onPlayAgain={openStart}
          />
        )}
        {screen === "result" && reverse && (
          <ResultCard
            text={text}
            language={language}
            title={ending === "won" ? text.won : text.reverseLost}
            right={rightAnswers(reverse)}
            total={reverse.questions.length}
            missed={reverse.answers.filter(({ isRight }) => !isRight)}
            onPlayAgain={openStart}
          />
        )}
      </WorldMap>
      {screen === "question" && game && (
        <div className={game.guesses.length === 0 ? "panel panel-first" : "panel"}>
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
          country={guess.country}
          isRight={guess.isRight}
          isLast={outcomeOf(game) !== "playing"}
          onNext={() => (outcomeOf(game) === "playing" ? ask(game) : setScreen("result"))}
        >
          {text.distance(guess.distance.toLocaleString(language), guess.nearest.name[language])}{" "}
          {guess.cost > 0 && text.cost(guess.cost.toLocaleString(language))}
        </AnswerPanel>
      )}
      {question && !choice && (
        <div
          // Each question starts with a panel of its own, and the keyboard on it.
          key={current}
          className={current === 0 ? "panel panel-choices panel-first" : "panel panel-choices"}
        >
          <Choices text={text} language={language} question={question} onChoose={chooseCapital} />
        </div>
      )}
      {question && choice && reverse && (
        <AnswerPanel
          text={text}
          language={language}
          country={choice.country}
          isRight={choice.isRight}
          isLast={reverseOutcome(reverse) !== "playing"}
          onNext={() =>
            reverseOutcome(reverse) === "playing" ? askReverse(reverse) : setScreen("result")
          }
          choices={<Choices text={text} language={language} question={question} answer={choice} />}
        />
      )}
      {screen === "start" && <Sources text={text} />}
      <HowToPlay
        ref={guide}
        way={wayOnScreen()}
        text={text}
        language={language}
        area={located?.area ?? area}
        distances={distances}
        playing={located?.distances}
        onChange={setDistances}
      />
      {isProgressOpen && (
        <ProgressPanel
          text={text}
          progress={progress.progress}
          today={progress.today}
          isKept={progress.isKept}
          onForget={progress.forget}
          onClose={() => setIsProgressOpen(false)}
        />
      )}
      <Loader
        isDone={mapState !== "loading"}
        hasSound={hasSound}
        label={text.loading}
        enterLabel={text.enter}
        onClear={(hasPressed) => {
          setIsOpen(true);
          setHasEntered(hasPressed);
        }}
      />
    </main>
  );
}
