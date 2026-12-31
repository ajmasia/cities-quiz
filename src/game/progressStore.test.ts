import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Answer } from "./progress";
import { forgetProgress, keepAnswer, openProgress } from "./progressStore";

const KEY = "cities-quiz-progress";

const right = (code: string): Answer => ({ code, day: 20_000, isRight: true, isOnMap: true });
const codesOf = ({ progress }: ReturnType<typeof openProgress>) => Object.keys(progress);

beforeEach(() => localStorage.clear());

afterEach(() => vi.restoreAllMocks());

test("each answer is kept, with the ones that another tab has kept since", () => {
  const [one, other] = [openProgress(), openProgress()];

  keepAnswer(one, right("FR"));

  const last = keepAnswer(other, right("ES"));

  expect(codesOf(last)).toEqual(["FR", "ES"]);
  expect(openProgress()).toEqual(last);
  expect(last.isKept).toBe(true);
});

test.each([
  "",
  '{"version":1,"capitals":{"FR":{"ste',
  "null",
  "[]",
  '{"version":1}',
  '{"version":1,"capitals":null}',
  '{"capitals":{"FR":{"steps":1,"forward":1,"due":2,"isLearned":false}}}',
])("what cannot be read starts again: %s", (saved) => {
  localStorage.setItem(KEY, saved);

  const opened = openProgress();

  expect(opened).toMatchObject({ progress: {}, isKept: true });
  expect(codesOf(keepAnswer(opened, right("FR")))).toEqual(["FR"]);
  expect(codesOf(openProgress())).toEqual(["FR"]);
});

test("a capital that is not well written is left out, and the others stay", () => {
  const good = { steps: 3, forward: 20_000, due: 20_007, isLearned: true };

  const capitals = {
    FR: good,
    ES: null,
    IT: { ...good, steps: 9 },
    DE: { ...good, steps: 1.5 },
    PT: { ...good, due: "tomorrow" },
    PL: { ...good, forward: undefined },
    GR: { ...good, isLearned: 1 },
  };

  localStorage.setItem(KEY, JSON.stringify({ version: 1, capitals }));

  expect(openProgress().progress).toEqual({ FR: good });
});

test("the progress of a later version of the game is not written over", () => {
  const later = '{"version":2,"other":[]}';

  localStorage.setItem(KEY, later);

  const opened = openProgress();
  const answered = keepAnswer(opened, right("FR"));

  expect(opened.isKept).toBe(false);
  expect(codesOf(answered)).toEqual(["FR"]);
  expect(answered.isKept).toBe(false);
  expect(localStorage.getItem(KEY)).toBe(later);
});

test("with no room to save, the answers last until the page closes, or until there is room", () => {
  const kept = keepAnswer(openProgress(), right("FR"));

  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });

  const unkept = keepAnswer(kept, right("ES"));

  expect(codesOf(unkept)).toEqual(["FR", "ES"]);
  expect(unkept.isKept).toBe(false);
  expect(codesOf(openProgress())).toEqual(["FR"]);

  full.mockRestore();
  expect(keepAnswer(unkept, right("IT")).isKept).toBe(true);
  expect(codesOf(openProgress())).toEqual(["FR", "ES", "IT"]);
});

test("forgetting the progress leaves the choices of the player", () => {
  localStorage.setItem("cities-quiz-sound", "off");
  localStorage.setItem("cities-quiz-distances", "100,250");
  keepAnswer(openProgress(), right("FR"));

  expect(forgetProgress()).toMatchObject({ progress: {}, isKept: true });
  expect(openProgress().progress).toEqual({});
  expect(localStorage.getItem("cities-quiz-sound")).toBe("off");
  expect(localStorage.getItem("cities-quiz-distances")).toBe("100,250");
});
