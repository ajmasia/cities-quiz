import type { Guess } from "./locate";

/** From green, for a right guess, to red, for one very far away. */
export const heatColors = { right: "#35d08f", near: "#ffd166", far: "#ff9a3d", lost: "#f0443e" };

/** The kilometres where the colour of a miss changes. */
export const NEAR = 400;

export const FAR = 1000;

export function heat({ isRight, distance }: Guess): string {
  if (isRight) return heatColors.right;

  if (distance < NEAR) return heatColors.near;

  return distance < FAR ? heatColors.far : heatColors.lost;
}
