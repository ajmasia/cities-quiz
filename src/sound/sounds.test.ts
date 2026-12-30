import { expect, test } from "vitest";

import { sounds, type Sound } from "./sounds";

test.each<[Sound, number]>([
  ["pin", 1],
  ["right", 1],
  ["wrong", 1],
  ["won", 2],
  ["lost", 2],
])("the sound of %s lasts %i s at most", (sound, longest) => {
  const ends = sounds[sound].map(({ start, length }) => start + length);

  expect(Math.max(...ends)).toBeLessThanOrEqual(longest);
});
