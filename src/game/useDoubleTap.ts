import { useEffect, useRef, type MouseEvent } from "react";

/** A second tap that comes sooner, in milliseconds, belongs to the one that opened what is on screen. */
const DOUBLE_TAP = 400;

/** Tells whether a click is the second half of a double tap, for what has just come under the finger. */
export function useDoubleTap() {
  const shownAt = useRef(0);

  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  // The keyboard clicks with no detail, and it has its own guard.
  return ({ detail }: MouseEvent) => detail > 0 && performance.now() - shownAt.current < DOUBLE_TAP;
}
