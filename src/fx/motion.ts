import { useEffect, useRef, useState } from "react";

export const isMotionReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const slowDown = (time: number) => 1 - (1 - time) ** 3;

/**
 * Calls `draw` on every frame with how far the animation is, from 0 to 1, until the function it
 * returns is called. With reduced motion it goes to the end at once.
 */
export function animate(
  duration: number,
  draw: (progress: number) => void,
  ease: (time: number) => number = slowDown,
): () => void {
  if (isMotionReduced()) {
    draw(1);

    return () => {};
  }

  const start = performance.now();

  let frame = requestAnimationFrame(function next(now) {
    const time = Math.min(Math.max((now - start) / duration, 0), 1);

    if (time < 1) frame = requestAnimationFrame(next);

    draw(ease(time));
  });

  return () => cancelAnimationFrame(frame);
}

/** A number that counts from its last value to the new one. */
export function useCounted(value: number): number {
  const [shown, setShown] = useState(value);
  const last = useRef(value);

  useEffect(() => {
    const from = last.current;

    if (from === value) return;

    return animate(900, (progress) => {
      last.current = Math.round(from + (value - from) * progress);
      setShown(last.current);
    });
  }, [value]);

  return shown;
}
