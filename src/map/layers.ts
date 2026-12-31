/** What the player turns on and off over the land. */
export const LAYERS = ["borders", "rivers", "relief"] as const;

export type Layer = (typeof LAYERS)[number];

export type Layers = Record<Layer, boolean>;

/** The ones that are downloaded when they are turned on, and may not come. */
export const LOADED_LAYERS = ["rivers", "relief"] as const;

export type LoadedLayer = (typeof LOADED_LAYERS)[number];

const DEFAULT_LAYERS: Layers = { borders: true, rivers: false, relief: false };

const KEY = "cities-quiz-layers";

/** The layers the player had on the last time. A browser can forbid to read or keep them. */
export function readLayers(): Layers {
  try {
    const kept = localStorage.getItem(KEY);

    if (kept !== null) {
      const names = kept.split(",");

      return {
        borders: names.includes("borders"),
        rivers: names.includes("rivers"),
        relief: names.includes("relief"),
      };
    }
  } catch {
    // The map starts with its own.
  }

  return DEFAULT_LAYERS;
}

export function keepLayers(layers: Layers) {
  try {
    localStorage.setItem(KEY, LAYERS.filter((layer) => layers[layer]).join(","));
  } catch {
    // The choice lasts until the page is closed.
  }
}
