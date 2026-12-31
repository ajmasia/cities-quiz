/** How near a tap has to be to the point of a capital, in pixels: on another country, and out of them. */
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

/** The country that a tap chooses, from the points of the capitals and the country under it. */
export function pick(points: Point[], under: string | undefined): string | undefined {
  const scoreOf = ({ distance, size }: Point) => distance - (size < TINY ? HELP : 0);
  const [best] = points
    .filter(({ distance }) => distance <= FAR)
    .toSorted((one, other) => scoreOf(one) - scoreOf(other));

  return best && (best.distance <= NEAR || !under) ? best.code : under;
}
