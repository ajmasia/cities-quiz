/** The kilometres that decide a guess. The player chooses them, and each game keeps its own. */
export interface Distances {
  /** A guess within them is right, and they never cost anything. */
  free: number;
  /** The most that one miss can take: `Infinity` for no limit. */
  most: number;
}

export const FREE_OPTIONS = [25, 50, 100, 150];

export const MOST_OPTIONS = [250, 500, 1000, Infinity];

export const DEFAULT_DISTANCES: Distances = { free: 50, most: 500 };

const KEY = "cities-quiz-distances";

/** The distances the player chose the last time. A browser can forbid to read or keep them. */
export function readDistances(): Distances {
  try {
    const [free, most] = (localStorage.getItem(KEY) ?? "").split(",").map(Number);

    if (FREE_OPTIONS.includes(free!) && MOST_OPTIONS.includes(most!)) {
      return { free: free!, most: most! };
    }
  } catch {
    // The game starts with its own.
  }

  return DEFAULT_DISTANCES;
}

export function keepDistances({ free, most }: Distances) {
  try {
    localStorage.setItem(KEY, `${free},${most}`);
  } catch {
    // The choice lasts until the page is closed.
  }
}
