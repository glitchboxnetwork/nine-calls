export const BPM = 112;
export const BEATS_PER_BAR = 4;
export const BARS = 8;
export const BEAT_SECONDS = 60 / BPM;
export const LOOP_SECONDS = BARS * BEATS_PER_BAR * BEAT_SECONDS;
export const GRID_BEATS = 0.25;
export const AUDIBLE_MIN_MIDI = 38;
export const AUDIBLE_MAX_MIDI = 83;

export type MusicStage = 0 | 1 | 2;
export type MusicVoice = "chord" | "bass" | "melody" | "storm";
export type MusicNote = {
  beat: number;
  midi: number;
  duration: number;
  voice: MusicVoice;
  volume: number;
};

export const HARMONY = [
  { bass: 38, chord: [62, 66, 69, 71], color: 73 }, // D6/9
  { bass: 45, chord: [61, 64, 66, 69], color: 67 }, // A add9
  { bass: 47, chord: [59, 62, 66, 69], color: 69 }, // Bm7
  { bass: 43, chord: [59, 62, 67, 69], color: 66 }, // Gmaj9
  { bass: 42, chord: [62, 66, 69, 71], color: 73 }, // D6/F#
  { bass: 40, chord: [59, 64, 66, 69], color: 74 }, // E7sus4
  { bass: 43, chord: [59, 62, 67, 69], color: 66 }, // Gmaj9
  { bass: 45, chord: [61, 64, 66, 69], color: 67 }, // A add9
] as const;

export const BASE_NOTES: readonly MusicNote[] = HARMONY.flatMap(({ bass, chord }, bar) => [
  ...chord.map((midi) => ({
    beat: bar * BEATS_PER_BAR, midi, duration: 1.1,
    voice: "chord" as const, volume: 0.045,
  })),
  ...[1.5, 3.5].flatMap((offset) => chord.slice(0, 3).map((midi) => ({
    beat: bar * BEATS_PER_BAR + offset, midi, duration: 0.3,
    voice: "chord" as const, volume: 0.045,
  }))),
  { beat: bar * BEATS_PER_BAR, midi: bass, duration: 1.6, voice: "bass" as const, volume: 0.11 },
  { beat: bar * BEATS_PER_BAR + 2, midi: bass + 7, duration: 0.8, voice: "bass" as const, volume: 0.08 },
  { beat: bar * BEATS_PER_BAR + 3, midi: bass, duration: 0.6, voice: "bass" as const, volume: 0.08 },
]);

export const MELODY_NOTES: readonly MusicNote[] = [
  { beat: 0.5, midi: 78, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 2.5, midi: 81, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 4.5, midi: 83, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 6.5, midi: 81, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 8.5, midi: 78, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 10.5, midi: 76, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 12.5, midi: 74, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 14.5, midi: 76, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 16.5, midi: 78, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 18.5, midi: 81, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 20.5, midi: 81, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 22.5, midi: 79, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 24.5, midi: 76, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 26.5, midi: 74, duration: 0.75, voice: "melody", volume: 0.055 },
  { beat: 28.5, midi: 73, duration: 0.8, voice: "melody", volume: 0.055 },
  { beat: 30.5, midi: 76, duration: 0.75, voice: "melody", volume: 0.055 },
];

export const MORNING_MELODY_NOTES: readonly MusicNote[] = MELODY_NOTES
  .filter((_, index) => index % 2 === 0)
  .map((note) => ({ ...note, volume: 0.045 }));

export const STORM_NOTES: readonly MusicNote[] = HARMONY.flatMap(({ bass, color }, bar) => [
  ...Array.from({ length: 8 }, (_, eighth) => ({
    beat: bar * BEATS_PER_BAR + eighth * 0.5,
    midi: bass + 12,
    duration: 0.28,
    voice: "storm" as const,
    volume: 0.03,
  })),
  {
    beat: bar * BEATS_PER_BAR + 2.5,
    midi: color,
    duration: 1.2,
    voice: "storm" as const,
    volume: 0.035,
  },
]);

const STAGE_NOTES: readonly (readonly MusicNote[])[] = [
  [...BASE_NOTES, ...MORNING_MELODY_NOTES],
  [...BASE_NOTES, ...MELODY_NOTES],
  [...BASE_NOTES, ...MELODY_NOTES, ...STORM_NOTES],
];

export function notesForStage(stage: MusicStage): readonly MusicNote[] {
  return STAGE_NOTES[stage]!;
}

const ATTACK_SECONDS = 0.01;
const RELEASE_SECONDS = 0.03;

function frequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function scheduleNote(context: BaseAudioContext, output: AudioNode, note: MusicNote, at: number): OscillatorNode[] {
  const duration = note.duration * BEAT_SECONDS;
  const attack = Math.min(ATTACK_SECONDS, duration * 0.1);
  const release = Math.min(RELEASE_SECONDS, duration * 0.2);
  const end = at + duration;
  const decayEnd = end - release;
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(note.voice === "bass" ? 700 : note.voice === "storm" ? 900 : note.voice === "chord" ? 2600 : 3600, at);
  envelope.gain.setValueAtTime(0, at);
  envelope.gain.linearRampToValueAtTime(note.volume, at + attack);
  envelope.gain.exponentialRampToValueAtTime(note.volume * 0.08, decayEnd);
  envelope.gain.linearRampToValueAtTime(0, end);
  filter.connect(envelope);
  envelope.connect(output);

  const oscillators: OscillatorNode[] = [];
  const oscillator = context.createOscillator();
  oscillator.type = note.voice === "bass" ? "sine" : note.voice === "storm" ? "sawtooth" : "triangle";
  oscillator.frequency.setValueAtTime(frequency(note.midi), at);
  oscillator.connect(filter);
  oscillator.start(at);
  oscillator.stop(end + 0.01);
  oscillators.push(oscillator);

  if (note.voice === "bass") {
    const harmonic = context.createOscillator();
    const harmonicGain = context.createGain();
    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(frequency(note.midi + 12), at);
    harmonicGain.gain.value = 0.16;
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    harmonic.start(at);
    harmonic.stop(end + 0.01);
    oscillators.push(harmonic);
  }
  return oscillators;
}

/** Schedule notes in a relative audio-clock window; works with live or offline audio contexts. */
export function scheduleMusic(
  context: BaseAudioContext,
  output: AudioNode,
  loopStartAt: number,
  fromOffset: number,
  untilOffset: number,
  stage: MusicStage,
): OscillatorNode[] {
  const from = Math.max(0, fromOffset);
  if (untilOffset <= from) return [];

  const notes = notesForStage(stage);
  const firstLoop = Math.floor(from / LOOP_SECONDS);
  const lastLoop = Math.ceil(untilOffset / LOOP_SECONDS) - 1;
  const scheduled: OscillatorNode[] = [];
  for (let loop = firstLoop; loop <= lastLoop; loop++) {
    for (const note of notes) {
      const offset = loop * LOOP_SECONDS + note.beat * BEAT_SECONDS;
      if (offset >= from && offset < untilOffset) {
        scheduled.push(...scheduleNote(context, output, note, loopStartAt + offset));
      }
    }
  }
  return scheduled;
}