import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AUDIBLE_MAX_MIDI, AUDIBLE_MIN_MIDI, BASE_NOTES, BARS, BEAT_SECONDS, BPM,
  GRID_BEATS, HARMONY, LOOP_SECONDS, MELODY_NOTES, MORNING_MELODY_NOTES,
  STORM_NOTES, notesForStage, scheduleMusic,
} from "../src/music.ts";

type AudioEvent = { value: number; time: number; ramp: boolean };
type CapturedNote = { start: number; stop: number };

function fakeAudioContext() {
  const notes: CapturedNote[] = [];
  const envelopes: AudioEvent[][] = [];
  const context = {
    createOscillator() {
      const note: CapturedNote = { start: -1, stop: -1 };
      notes.push(note);
      return {
        type: "sine" as OscillatorType,
        frequency: { setValueAtTime() {} },
        connect() {},
        start(at: number) { note.start = at; },
        stop(at: number) { note.stop = at; },
      };
    },
    createGain() {
      const envelope: AudioEvent[] = [];
      envelopes.push(envelope);
      return {
        gain: {
          value: 1,
          setValueAtTime(value: number, time: number) { envelope.push({ value, time, ramp: false }); },
          linearRampToValueAtTime(value: number, time: number) { envelope.push({ value, time, ramp: true }); },
          exponentialRampToValueAtTime(value: number, time: number) { envelope.push({ value, time, ramp: true }); },
        },
        connect() {},
      };
    },
    createBiquadFilter() {
      return { type: "lowpass" as BiquadFilterType, frequency: { value: 0, setValueAtTime() {} }, connect() {} };
    },
  };
  return { context: context as unknown as BaseAudioContext, notes, envelopes };
}

function oscillatorCount(notes: readonly { voice: string }[]) {
  return notes.reduce((count, note) => count + (note.voice === "bass" ? 2 : 1), 0);
}

test("music is an eight-bar 112 BPM loop with grid-aligned, in-range notes", () => {
  assert.equal(BPM, 112);
  assert.equal(BARS, 8);
  assert.equal(LOOP_SECONDS, BARS * 4 * BEAT_SECONDS);
  assert.equal(GRID_BEATS, 0.25);
  assert.ok(BASE_NOTES.some((note) => note.voice === "chord"));
  assert.ok(BASE_NOTES.some((note) => note.voice === "bass"));
  assert.ok(MELODY_NOTES.length > 0);
  assert.equal(MORNING_MELODY_NOTES.length, BARS);
  assert.ok(STORM_NOTES.length > 0);

  const stages = [0, 1, 2] as const;
  for (const stage of stages) {
    const notes = notesForStage(stage);
    for (const note of notes) {
      assert.ok(Math.abs(note.beat / GRID_BEATS - Math.round(note.beat / GRID_BEATS)) < 1e-9, `${note.voice} at beat ${note.beat} is off grid`);
      assert.ok(note.midi >= AUDIBLE_MIN_MIDI && note.midi <= AUDIBLE_MAX_MIDI, `${note.voice} midi ${note.midi} is out of range`);
      if (note.voice === "bass") assert.ok(note.midi + 12 <= AUDIBLE_MAX_MIDI, "bass octave harmonic is in range");
      assert.ok(note.beat + note.duration <= BARS * 4, `${note.voice} runs past the loop`);
    }
    for (let bar = 0; bar < BARS; bar++) {
      assert.ok(notes.some((note) => note.beat >= bar * 4 && note.beat < (bar + 1) * 4), `stage ${stage} has a note in bar ${bar + 1}`);
    }
  }

  const chordStarts = new Map<number, number>();
  for (const note of BASE_NOTES.filter((item) => item.voice === "chord")) {
    chordStarts.set(note.beat, (chordStarts.get(note.beat) ?? 0) + 1);
  }
  for (let bar = 0; bar < BARS; bar++) {
    assert.equal(chordStarts.get(bar * 4), 4, `bar ${bar + 1} chord is played together`);
    assert.equal(chordStarts.get(bar * 4 + 1.5), 3, `bar ${bar + 1} first off-beat chord is together`);
    assert.equal(chordStarts.get(bar * 4 + 3.5), 3, `bar ${bar + 1} second off-beat chord is together`);
  }

  const scale = new Set([0, 2, 4, 6, 7, 9, 11]); // D major
  for (const note of MELODY_NOTES.filter((item) => item.duration > 0.5)) {
    const bar = Math.floor(note.beat / 4);
    const pitchClass = note.midi % 12;
    const chord = new Set(HARMONY[bar]!.chord.map((midi) => midi % 12));
    assert.ok(note.beat + note.duration <= (bar + 1) * 4, `melody midi ${note.midi} runs past bar ${bar + 1}`);
    assert.ok(chord.has(pitchClass) || scale.has(pitchClass), `melody midi ${note.midi} clashes in bar ${bar + 1}`);
    if (bar === 4) assert.ok(chord.has(pitchClass), "bar 5 melody uses a chord tone");
  }
  assert.equal(new Set(MORNING_MELODY_NOTES.map((note) => Math.floor(note.beat / 4))).size, BARS);

  const stormPulse = STORM_NOTES.filter((note) => note.duration === 0.28);
  assert.ok(stormPulse.every((note) => note.midi >= 50 && note.midi <= 59), "storm pulse is in the laptop-audible range");
  assert.equal(stormPulse.length, BARS * 8);
  assert.deepEqual(notesForStage(0), [...BASE_NOTES, ...MORNING_MELODY_NOTES]);
  assert.deepEqual(notesForStage(1), [...BASE_NOTES, ...MELODY_NOTES]);
  assert.deepEqual(notesForStage(2), [...BASE_NOTES, ...MELODY_NOTES, ...STORM_NOTES]);
});

test("music layers use the intended note volumes", () => {
  assert.ok(BASE_NOTES.filter((note) => note.voice === "chord").every((note) => note.volume === 0.045));
  assert.ok(BASE_NOTES.filter((note) => note.voice === "bass" && note.beat % 4 === 0).every((note) => note.volume === 0.11));
  assert.ok(BASE_NOTES.filter((note) => note.voice === "bass" && note.beat % 4 !== 0).every((note) => note.volume === 0.08));
  assert.ok(STORM_NOTES.filter((note) => note.duration === 0.28).every((note) => note.volume === 0.03));
  assert.ok(STORM_NOTES.filter((note) => note.duration === 1.2).every((note) => note.volume === 0.035));
});

test("scheduler selects only notes in its audio-clock window and plucks decay to silence", () => {
  const { context, notes, envelopes } = fakeAudioContext();
  const loopStartAt = 12.5;
  const from = BEAT_SECONDS * 1.5;
  const until = BEAT_SECONDS * 3.5;
  const expected = notesForStage(1).filter((note) => note.beat * BEAT_SECONDS >= from && note.beat * BEAT_SECONDS < until);

  const scheduled = scheduleMusic(context, {} as AudioNode, loopStartAt, from, until, 1);

  assert.equal(scheduled.length, oscillatorCount(expected));
  assert.equal(notes.length, oscillatorCount(expected));
  const noteEnvelopes = envelopes.filter((envelope) => envelope.length > 0);
  assert.equal(noteEnvelopes.length, expected.length);
  for (const note of notes) {
    assert.ok(note.start >= loopStartAt + from && note.start < loopStartAt + until);
    assert.ok(note.stop > note.start);
  }
  for (const envelope of noteEnvelopes) {
    assert.equal(envelope[0]!.value, 0);
    assert.ok(Math.abs(envelope[1]!.time - envelope[0]!.time - 0.01) < 1e-9, "attack lasts 0.01 seconds");
    assert.ok(Math.abs(envelope[2]!.value - envelope[1]!.value * 0.08) < 1e-9, "decay reaches eight percent of the note volume");
    assert.ok(Math.abs(envelope[3]!.time - envelope[2]!.time - 0.03) < 1e-9, "release lasts 0.03 seconds");
    assert.equal(envelope.at(-1)!.value, 0);
    assert.equal(envelope.at(-1)!.ramp, true);
    assert.ok(envelope.some((event) => event.ramp && event.value > 0 && event.value < envelope[1]!.value), "an exponential decay approaches silence");
  }
});

test("all stages repeat at the same exact loop boundaries", () => {
  const { context, notes } = fakeAudioContext();
  const start = 3;
  for (const stage of [0, 1, 2] as const) {
    const stageNotes = notesForStage(stage);
    const startIndex = notes.length;
    const firstLoop = scheduleMusic(context, {} as AudioNode, start, 0, LOOP_SECONDS, stage);
    const secondLoop = scheduleMusic(context, {} as AudioNode, start, LOOP_SECONDS, LOOP_SECONDS * 2, stage);
    const count = oscillatorCount(stageNotes);

    assert.equal(firstLoop.length, count);
    assert.equal(secondLoop.length, count);
    for (let i = 0; i < count; i++) {
      assert.ok(Math.abs(notes[startIndex + i + count]!.start - notes[startIndex + i]!.start - LOOP_SECONDS) < 1e-9);
    }
  }
});