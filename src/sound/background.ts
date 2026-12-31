import { wakeAudio } from "./audio";
import { soundLeft } from "./sounds";

/** Its notes are the numbers of the keys of a piano, where 69 is the A of 440 hertz. */
interface Background {
  /** The notes that never stop, under everything else. */
  chord: number[];
  /** What is higher than this is softened, in hertz: the lower, the darker it sounds. */
  brightness: number;
  /** The notes that ring now and then. */
  bells: number[];
  /** The bells go up, and not anywhere. */
  isRising?: boolean;
  /** The shortest and the longest time between two bells, in seconds. */
  every: [number, number];
  /** How loud each bell is, from 0 to 1. */
  loudness: number;
}

/** What sounds behind the start, and behind the result of each ending. */
export const backgrounds = {
  start: {
    chord: [38, 45, 50, 57],
    brightness: 520,
    bells: [74, 76, 78, 81, 85, 86],
    every: [2.2, 5],
    loudness: 0.05,
  },
  won: {
    chord: [43, 50, 59, 62, 66],
    brightness: 1100,
    bells: [67, 71, 74, 76, 78, 83],
    isRising: true,
    every: [0.7, 1.8],
    loudness: 0.06,
  },
  lost: {
    chord: [35, 42, 47, 50],
    brightness: 420,
    bells: [59, 62, 66, 69],
    every: [3, 6],
    loudness: 0.05,
  },
} satisfies Record<string, Background>;

export type BackgroundName = keyof typeof backgrounds;

/** From 0 to 1, for all of it: it stays under the other sounds. */
const VOLUME = 0.5;

/** The loudness of each note of the chord, and how much it comes and goes. */
const CHORD = { loudness: 0.07, swell: 0.035 };

/**
 * The silence before it comes in, in seconds: long enough for the browser to open the speakers. All of
 * it is made and set for later before it is heard, so a page that is busy cannot cut its first moment.
 */
const WAIT = 0.6;

/** The time it takes to come in, in seconds. */
const ENTRANCE = 3;

/** How loud it is on the way in: it starts and ends more slowly than a straight line. */
const RISE = Float32Array.from({ length: 65 }, (_, step) => (step / 64) ** 2 * (3 - step / 32));

/** The time until the first bell once it comes in, in seconds. */
const FIRST_BELL = 2.5;

/** How fast it goes: each of these times, in seconds, leaves a third of what was left. */
export const FADE = { slow: 0.35, atOnce: 0.02 };

/** Goes down at that pace, and then stops everything. */
type FadeOut = (pace: number) => void;

let current: { name: BackgroundName; stop: FadeOut } | undefined;

/** The ones that sound, also while they go. */
const sounding = new Set<FadeOut>();

/** Brings a background in little by little, once no other sound is playing. The last one goes. */
export function startBackground(name: BackgroundName) {
  if (current?.name === name) return;

  stopBackground(FADE.slow);

  // It is asked for now, and not after the wait, because the browser looks at what the player did.
  const audio = wakeAudio();

  if (audio) current = { name, stop: playBackground(audio, backgrounds[name]) };
}

/** Takes the background away. At once, it also takes one that was already going. */
export function stopBackground(pace: number) {
  current?.stop(pace);
  current = undefined;

  if (pace === FADE.atOnce) for (const fadeOut of sounding) fadeOut(pace);
}

const hertz = (key: number) => 440 * 2 ** ((key - 69) / 12);

const between = (least: number, most: number) => least + Math.random() * (most - least);

function playBackground(audio: AudioContext, background: Background): FadeOut {
  const { chord, brightness, bells, isRising, every, loudness } = background;
  const now = audio.currentTime;
  const wait = soundLeft(audio) + WAIT;
  const playing = new Set<OscillatorNode>();

  // One brings it in and the other takes it away, so leaving halfway makes no jump.
  const entrance = new GainNode(audio, { gain: 0 });
  const exit = new GainNode(audio, { gain: VOLUME });

  entrance.gain.setValueAtTime(0, now);
  entrance.gain.setValueCurveAtTime(RISE, now + wait, ENTRANCE);
  entrance.connect(exit).connect(audio.destination);

  /** The voices start apart while nothing is heard yet, or all their waves would go up at once. */
  const apart = () => now + Math.random() * WAIT;

  function sound(options: OscillatorOptions, target: AudioNode | AudioParam, from = apart()) {
    const oscillator = new OscillatorNode(audio, options);

    // Both kinds of target are the same for the browser, and not for the types.
    oscillator.connect(target as AudioNode);
    oscillator.start(from);
    playing.add(oscillator);

    oscillator.onended = () => {
      playing.delete(oscillator);
      oscillator.disconnect();

      if (playing.size > 0) return;

      exit.disconnect();
      sounding.delete(fadeOut);
    };

    return oscillator;
  }

  /** Moves a value up and down, so slowly that it is not heard as a note. */
  function sway(target: AudioParam, frequency: number, depth: number) {
    const amount = new GainNode(audio, { gain: depth });

    amount.connect(target);
    sound({ frequency }, amount);
  }

  const filter = new BiquadFilterNode(audio, { type: "lowpass", frequency: brightness, Q: 0.6 });

  filter.connect(entrance);
  sway(filter.frequency, 0.05, brightness * 0.35);

  for (const [index, key] of chord.entries()) {
    const level = new GainNode(audio, { gain: CHORD.loudness });

    level.connect(filter);
    // Each note at its own pace, so the chord is never twice the same.
    sway(level.gain, 0.03 + index * 0.017, CHORD.swell);

    // Two voices a little out of tune sound wider than one.
    for (const detune of [-6, 5]) {
      sound({ type: "triangle", frequency: hertz(key), detune }, level);
    }
  }

  const far = echo(audio, entrance);
  let step = 0;
  let timer = setTimeout(ring, (wait + FIRST_BELL) * 1000);

  function ring() {
    if (isRising) step += Math.random() < 0.75 ? 1 : 2;
    else step = Math.floor(Math.random() * bells.length);

    const from = audio.currentTime + 0.05;
    const level = new GainNode(audio, { gain: 0 });

    level.gain.setValueAtTime(0, from);
    level.gain.linearRampToValueAtTime(loudness, from + 0.08);
    level.gain.exponentialRampToValueAtTime(0.0001, from + 2.6);
    level.connect(far);

    sound({ frequency: hertz(bells[step % bells.length]!) }, level, from).stop(from + 2.7);
    timer = setTimeout(ring, between(...every) * 1000);
  }

  function fadeOut(asked: number) {
    const end = audio.currentTime;
    // One that is still silent never comes in.
    const pace = end < now + wait ? FADE.atOnce : asked;

    clearTimeout(timer);
    exit.gain.setTargetAtTime(0, end, pace);

    // By then, less than a thousandth is left.
    for (const oscillator of playing) oscillator.stop(end + 7 * pace);
  }

  sounding.add(fadeOut);

  return fadeOut;
}

/** Repeats what it takes, softer and softer, as if it came from far away. */
function echo(audio: AudioContext, output: AudioNode): AudioNode {
  const input = new GainNode(audio);
  const delay = new DelayNode(audio, { delayTime: 0.47 });
  const soft = new BiquadFilterNode(audio, { type: "lowpass", frequency: 1800 });
  const again = new GainNode(audio, { gain: 0.55 });

  input.connect(output);
  input.connect(delay).connect(soft).connect(output);
  soft.connect(again).connect(delay);

  return input;
}
