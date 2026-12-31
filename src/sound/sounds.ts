import { wakeAudio } from "./audio";

interface Note {
  /** In hertz. */
  pitch: number;
  /** In seconds, from the start of the sound. */
  start: number;
  length: number;
}

/** Every sound of the game, as the notes the browser plays. */
export const sounds = {
  launch: [
    { pitch: 196, start: 0, length: 0.9 },
    { pitch: 294, start: 0.16, length: 0.8 },
    { pitch: 392, start: 0.32, length: 0.7 },
    { pitch: 587, start: 0.48, length: 0.9 },
  ],
  pin: [{ pitch: 660, start: 0, length: 0.12 }],
  right: [
    { pitch: 659, start: 0, length: 0.18 },
    { pitch: 988, start: 0.1, length: 0.35 },
  ],
  wrong: [
    { pitch: 294, start: 0, length: 0.2 },
    { pitch: 220, start: 0.14, length: 0.35 },
  ],
  won: [
    { pitch: 523, start: 0, length: 0.25 },
    { pitch: 659, start: 0.14, length: 0.25 },
    { pitch: 784, start: 0.28, length: 0.25 },
    { pitch: 1047, start: 0.42, length: 0.8 },
  ],
  lost: [
    { pitch: 392, start: 0, length: 0.3 },
    { pitch: 311, start: 0.22, length: 0.3 },
    { pitch: 262, start: 0.44, length: 0.8 },
  ],
} satisfies Record<string, Note[]>;

export type Sound = keyof typeof sounds;

/** From 0 to 1. Soft, to go with the game and not to surprise. */
const VOLUME = 0.12;

/** The time a note takes to reach its volume: without it, it starts with a click. */
const ATTACK = 0.01;

/** When the last sound ends, in the time of the audio. */
let endsAt = 0;

/** How much is left of the sounds that are playing, in seconds. */
export const soundLeft = (audio: AudioContext) => Math.max(endsAt - audio.currentTime, 0);

export function play(sound: Sound) {
  const audio = wakeAudio();

  if (!audio) return;

  for (const note of sounds[sound]) {
    playNote(audio, note);
    endsAt = Math.max(endsAt, audio.currentTime + note.start + note.length);
  }
}

function playNote(audio: AudioContext, { pitch, start, length }: Note) {
  const from = audio.currentTime + start;
  const oscillator = new OscillatorNode(audio, { type: "triangle", frequency: pitch });
  const volume = new GainNode(audio, { gain: 0 });

  volume.gain.setValueAtTime(0, from);
  volume.gain.linearRampToValueAtTime(VOLUME, from + ATTACK);
  volume.gain.exponentialRampToValueAtTime(0.0001, from + length);

  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(from);
  oscillator.stop(from + length);
}
