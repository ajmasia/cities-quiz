let context: AudioContext | undefined;

/**
 * What plays every sound, or nothing where the browser cannot. Browsers only allow sound once the
 * player has done something on the page, so the first call must come from a tap, a click or a key.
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
