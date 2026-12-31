import { useEffect, useEffectEvent, useRef, useState, type MouseEvent } from "react";

import logo from "../logo-white.svg";
import { isAudioHeld, wakeAudio } from "../sound/audio";
import { isMotionReduced } from "./motion";

/** The time the logo stays at least, so that it is not a flash, in milliseconds. */
const SHORTEST = 1100;

/** The time some browsers take to say that they allow sound, in milliseconds. */
const ANSWER = 500;

/** The time the cover takes to clear, as in `.loader-clearing`. */
const CLEARING = 1200;

/** The longest time between the two taps of a double one, in milliseconds. */
const DOUBLE_TAP = 400;

interface Props {
  isDone: boolean;
  /** Something will sound, so where the browser holds the sound back, the player has to enter. */
  hasSound: boolean;
  label: string;
  enterLabel: string;
  /** It starts to clear, and what is under it can come in. The player may have pressed the button. */
  onClear: (hasEntered: boolean) => void;
}

/** Covers the page while the map loads, and then clears like mist. */
export function Loader({ isDone, hasSound, label, enterLabel, onClear }: Props) {
  const [stage, setStage] = useState<"covering" | "waiting" | "clearing" | "gone">("covering");
  const [openedAt] = useState(() => performance.now());
  /** The player had to enter, so the button is there until the cover goes. */
  const [hasButton, setHasButton] = useState(false);

  const button = useRef<HTMLButtonElement>(null);

  function clear(hasEntered: boolean) {
    setStage("clearing");
    onClear(hasEntered);
  }

  function press(event: MouseEvent<HTMLButtonElement>) {
    // It took the focus by itself, and the browser would go on showing where it is: it is now the
    // focus of a mouse or a finger. The second tap of a double one takes no focus.
    if (stage === "waiting") event.currentTarget.blur();
    else event.preventDefault();
  }

  const finish = useEffectEvent(() => {
    if (hasSound && isAudioHeld()) {
      setStage("waiting");
      setHasButton(true);
    } else {
      clear(false);

      if (isMotionReduced()) setStage("gone");
    }
  });

  // It asks while the map loads, to know the answer by the end.
  useEffect(() => {
    if (hasSound && stage === "covering") wakeAudio();
  }, [hasSound, stage]);

  useEffect(() => {
    // The map can still fail while the player has not entered.
    if (!isDone || !(stage === "covering" || (stage === "waiting" && !hasSound))) return;

    const answer = hasSound && isAudioHeld() ? ANSWER : 0;
    const shortest = isMotionReduced() ? answer : SHORTEST;
    const timer = setTimeout(finish, Math.max(openedAt + shortest - performance.now(), 0));

    return () => clearTimeout(timer);
  }, [isDone, hasSound, stage, openedAt]);

  // Nothing else on the page can be pressed.
  useEffect(() => {
    if (hasButton) button.current?.focus();
  }, [hasButton]);

  useEffect(() => {
    if (stage !== "clearing") return;

    // With reduced motion the card is in its place at once, and only a double tap has to end.
    const timer = setTimeout(() => setStage("gone"), isMotionReduced() ? DOUBLE_TAP : CLEARING);

    return () => clearTimeout(timer);
  }, [stage]);

  if (stage === "gone") return null;

  return (
    <div className={`loader loader-${stage}`}>
      <div className="loader-mark">
        {/* They turn while it loads. */}
        {!hasButton && <span />}
        {!hasButton && <span />}
        <img src={logo} alt="" />
      </div>
      {/* The title of the start says it to a screen reader. */}
      <p className="loader-name" aria-hidden="true">
        Cities Quiz
      </p>
      {hasButton ? (
        <button
          type="button"
          className="action"
          ref={button}
          // While it leaves, it only takes the second tap of a double one.
          tabIndex={stage === "waiting" ? 0 : -1}
          onMouseDown={press}
          onClick={() => stage === "waiting" && clear(true)}
        >
          {enterLabel}
        </button>
      ) : (
        <output>{label}</output>
      )}
    </div>
  );
}
