import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MUSIC_DUCKED_VOLUME, MUSIC_LOOKAHEAD, MUSIC_VOLUME, musicGainTarget, startMusic, stopMusic,
} from "../src/sound.ts";

test("music stays scheduled ahead and ducks by about eight decibels", () => {
  assert.ok(MUSIC_LOOKAHEAD >= 0.5);
  const duckingDb = 20 * Math.log10(MUSIC_VOLUME / MUSIC_DUCKED_VOLUME);
  assert.ok(duckingDb >= 7 && duckingDb <= 9);
});

test("music output does not create a dynamics compressor", () => {
  let compressorsCreated = 0;
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  class FakeAudioContext {
    currentTime = 0;
    state: AudioContextState = "running";
    destination = {} as AudioNode;
    createGain() {
      return {
        gain: { value: 0, cancelScheduledValues() {}, setTargetAtTime() {} },
        connect() {},
      } as unknown as GainNode;
    }
    createDynamicsCompressor() {
      compressorsCreated++;
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        connect() {},
      } as unknown as DynamicsCompressorNode;
    }
  }

  Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: FakeAudioContext });
  try {
    startMusic();
    assert.equal(compressorsCreated, 0);
  } finally {
    stopMusic();
    if (originalDescriptor) Object.defineProperty(globalThis, "AudioContext", originalDescriptor);
    else Reflect.deleteProperty(globalThis, "AudioContext");
  }
});

test("a duck-state change cannot raise the gain after music stops", () => {
  assert.equal(musicGainTarget(false, false, false), 0);
  assert.equal(musicGainTarget(false, false, true), 0);
  assert.equal(musicGainTarget(true, false, false), MUSIC_VOLUME);
  assert.equal(musicGainTarget(true, false, true), MUSIC_DUCKED_VOLUME);
  assert.equal(musicGainTarget(true, true, false), 0);
});