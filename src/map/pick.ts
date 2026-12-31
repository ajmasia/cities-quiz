/** How near a tap has to be to the point of a capital, in pixels: on other land, and at sea. */
const NEAR = 12;

const FAR = 24;

/** A country smaller than this on the screen, in pixels, is hard to tap. */
const TINY = 24;

/** How much nearer the point of a tiny country counts: Rome is over the Vatican until the map is close. */
const HELP = 4;

export interface Point {
  code: string;
  /** From the tap to the capital, in pixels. */
  distance: number;
  /** How large its country is on the screen, in pixels. */
  size: number;
}

/** What a tap falls on, besides a country of the area: other land chooses nothing. */
export type Ground = "sea" | "notAsked" | (string & {});

/** The country that a tap chooses, from the points of the capitals and what is under it. */
export function pick(points: Point[], under: Ground): string | undefined {
  const scoreOf = ({ distance, size }: Point) => distance - (size < TINY ? HELP : 0);
  const [best] = points
    .filter(({ distance }) => distance <= FAR)
    .toSorted((one, other) => scoreOf(one) - scoreOf(other));

  if (best && (best.distance <= NEAR || under === "sea")) return best.code;

  return under === "sea" || under === "notAsked" ? undefined : under;
}
