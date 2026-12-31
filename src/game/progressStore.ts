import { LAST_STEP, remember, type Answer, type Memory, type Progress } from "./progress";

const KEY = "cities-quiz-progress";

/** It goes up when what is saved changes its shape, and the older ones have to be read too. */
const VERSION = 1;

/** The progress as this page knows it. */
export interface KeptProgress {
  progress: Progress;
  /** The answers of this page that could not be saved. */
  unsaved: readonly Answer[];
  /** Whether the progress will be here the next time. */
  isKept: boolean;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMemory = (value: unknown): value is Memory =>
  isObject(value) &&
  Number.isInteger(value.steps) &&
  (value.steps as number) >= 0 &&
  (value.steps as number) <= LAST_STEP &&
  (value.forward === null || Number.isInteger(value.forward)) &&
  Number.isInteger(value.due) &&
  typeof value.isLearned === "boolean";

/** What is saved, or nothing when it is cut. A later version of the game may have written it. */
function read(): { progress: Progress; isLater: boolean } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");

    if (isObject(saved) && Number(saved.version) > VERSION) return { progress: {}, isLater: true };

    if (isObject(saved) && saved.version === VERSION && isObject(saved.capitals)) {
      const memories = Object.entries(saved.capitals).filter(([, memory]) => isMemory(memory));

      return { progress: Object.fromEntries(memories) as Progress, isLater: false };
    }
  } catch {
    // The browser forbids it, or it is not whole.
  }

  return { progress: {}, isLater: false };
}

/** Tells whether the browser has saved it. */
function write(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);

    return true;
  } catch {
    return false;
  }
}

function canWrite(): boolean {
  const probe = `${KEY}-probe`;

  if (!write(probe, "")) return false;

  localStorage.removeItem(probe);

  return true;
}

/** Reads what is saved, with the answers of this page that are not. */
export function openProgress(unsaved: readonly Answer[] = []): KeptProgress {
  const { progress, isLater } = read();

  return {
    progress: unsaved.reduce(remember, progress),
    unsaved,
    isKept: unsaved.length === 0 && !isLater && canWrite(),
  };
}

/** Saves one more answer. It reads first, because another tab may have saved its own. */
export function keepAnswer(kept: KeptProgress, answer: Answer): KeptProgress {
  const { progress: saved, isLater } = read();
  const unsaved = [...kept.unsaved, answer];
  const progress = unsaved.reduce(remember, saved);
  const text = JSON.stringify({ version: VERSION, capitals: progress });

  return !isLater && write(KEY, text)
    ? { progress, unsaved: [], isKept: true }
    : { progress, unsaved, isKept: false };
}

/** Whether another tab has changed the progress. With no key, it has deleted everything. */
export const isProgressChange = ({ key }: StorageEvent) => key === KEY || key === null;

/** Deletes the progress, and nothing else that the browser keeps for the game. */
export function forgetProgress(): KeptProgress {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // There was nothing to delete.
  }

  return openProgress();
}
