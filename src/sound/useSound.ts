import { useState } from "react";

import { play, type Sound } from "./sounds";

const KEY = "cities-quiz-sound";

/** Whether the player has muted the game. A browser can forbid to read or keep it. */
function readIsOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function keepIsOn(isOn: boolean) {
  try {
    localStorage.setItem(KEY, isOn ? "on" : "off");
  } catch {
    // The choice lasts until the page is closed.
  }
}

/** The sounds of the game, on unless the player has muted them. */
export function useSound() {
  const [isOn, setIsOn] = useState(readIsOn);

  function toggle() {
    setIsOn(!isOn);
    keepIsOn(!isOn);
  }

  function playIfOn(sound: Sound) {
    if (isOn) play(sound);
  }

  return { isOn, toggle, play: playIfOn };
}
