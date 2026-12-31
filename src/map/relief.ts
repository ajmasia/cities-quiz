import type { AddProtocolAction } from "maplibre-gl";

/** How the addresses of its pictures start, for MapLibre to ask `loadRelief` for them. */
export const RELIEF_PROTOCOL = "relief";

/** The grey of the sea and of flat land. What is darker is in the shade: see scripts/build-relief.ts. */
const FLAT = 206;

/** A grey this near to the flat one is only noise that the compression leaves. */
const NOISE = 2;

/** What the slopes put over the land: how fast they get their colour, and the most they take of it. */
export const SHADE = { color: [4, 24, 38], strength: 2.4, most: 0.75 } as const;

export const LIGHT = { color: [190, 236, 240], strength: 1.8, most: 0.2 } as const;

/** The colour of each grey, as four bytes in a row. */
const palette = new Uint8ClampedArray(256 * 4);

for (let grey = 0; grey < 256; grey += 1) {
  const slope = grey - FLAT;
  const { color, strength, most } = slope < 0 ? SHADE : LIGHT;
  const steepness = Math.max(Math.abs(slope) - NOISE, 0) / FLAT;

  palette.set([...color, Math.min(steepness * strength, most) * 255], grey * 4);
}

/** Gives a grey picture the colours of the map. The sea and flat land become see-through. */
export function tint(pixels: Uint8ClampedArray) {
  for (let index = 0; index < pixels.length; index += 4) {
    const grey = pixels[index]! * 4;

    pixels[index] = palette[grey]!;
    pixels[index + 1] = palette[grey + 1]!;
    pixels[index + 2] = palette[grey + 2]!;
    pixels[index + 3] = palette[grey + 3]!;
  }
}

/**
 * Loads one picture of the relief. They are kept grey because a browser cannot write a small one
 * that is see-through, and so its colours are here.
 */
export const loadRelief: AddProtocolAction = async ({ url }, { signal }) => {
  const path = url.replace(`${RELIEF_PROTOCOL}://`, "");
  const response = await fetch(`${import.meta.env.BASE_URL}relief/${path}.webp`, { signal });

  // MapLibre says nothing of a picture that is missing, and all of them are there.
  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);

  const grey = await createImageBitmap(await response.blob());
  const { width, height } = grey;
  const context = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  })!;

  context.drawImage(grey, 0, 0);
  grey.close();

  const picture = context.getImageData(0, 0, width, height);

  tint(picture.data);

  return { data: await createImageBitmap(picture) };
};
