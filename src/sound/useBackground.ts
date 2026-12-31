import { useEffect, useState, useSyncExternalStore } from "react";

import { FADE, startBackground, stopBackground, type BackgroundName } from "./background";

/** A finger only counts once it leaves the screen, and a screen reader may send the click alone. */
const GESTURES = ["pointerup", "keydown", "click"];

/** Whether the player has done something on the page: no browser plays anything before. */
function useHasActed(): boolean {
  const [hasActed, setHasActed] = useState(false);

  useEffect(() => {
    if (hasActed) return;

    const act = () => {
      // Some keys, such as Escape, do not count for the browser.
      if (navigator.userActivation?.hasBeenActive !== false) setHasActed(true);
    };

    for (const gesture of GESTURES) window.addEventListener(gesture, act);

    return () => {
      for (const gesture of GESTURES) window.removeEventListener(gesture, act);
    };
  }, [hasActed]);

  return hasActed;
}

function watchPage(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);

  return () => document.removeEventListener("visibilitychange", onChange);
}

/** Plays the background of what the player is looking at, or none. */
export function useBackground(name: BackgroundName | undefined, isOn: boolean) {
  const hasActed = useHasActed();
  const isHidden = useSyncExternalStore(watchPage, () => document.hidden);

  useEffect(() => {
    if (!isOn || isHidden) stopBackground(FADE.atOnce);
    else if (name && hasActed) startBackground(name);
    else stopBackground(FADE.slow);
  }, [name, isOn, isHidden, hasActed]);

  useEffect(() => () => stopBackground(FADE.atOnce), []);
}
