let context: AudioContext | undefined;

/**
 * What plays every sound, or nothing where the browser cannot. Most browsers hold it until the player
 * does something on the page, and then a tap, a click or a key has to call this again.
 */
export function wakeAudio(): AudioContext | undefined {
  try {
    context ??= new AudioContext();
  } catch {
    // The game goes on: no sound says anything that the screen does not show.
    return undefined;
  }

  // A phone stops it when the player goes to another app.
  if (context.state !== "running") void context.resume().catch(() => {});

  return context;
}

/** Whether the browser holds the sound back. Some take a moment after `wakeAudio` to let it go. */
export const isAudioHeld = () => context !== undefined && context.state !== "running";
