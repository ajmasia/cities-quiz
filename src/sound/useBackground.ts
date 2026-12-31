import { useEffect, useSyncExternalStore } from "react";

import { FADE, startBackground, stopBackground, type BackgroundName } from "./background";

function watchPage(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);

  return () => document.removeEventListener("visibilitychange", onChange);
}

/** Plays the background of what the player is looking at, or none. */
export function useBackground(name: BackgroundName | undefined, isOn: boolean) {
  const isHidden = useSyncExternalStore(watchPage, () => document.hidden);

  useEffect(() => {
    if (!isOn || isHidden) stopBackground(FADE.atOnce);
    else if (name) startBackground(name);
    else stopBackground(FADE.slow);
  }, [name, isOn, isHidden]);

  useEffect(() => () => stopBackground(FADE.atOnce), []);
}
