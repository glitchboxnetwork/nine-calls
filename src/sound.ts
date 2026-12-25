// Short synth sounds, so there are no audio files to license.

import { scheduleMusic, type MusicStage } from "./music.ts";

let ctx: AudioContext | null = null;
let muted = false;
let musicOutput: GainNode | null = null;
let musicPlaying = false;
let musicDucked = false;
let musicStage: MusicStage = 0;
let musicStartAt = 0;
let nextMusicAt = 0;
const musicVoices = new Set<OscillatorNode>();
export const MUSIC_VOLUME = 0.55;
export const MUSIC_DUCKED_VOLUME = 0.22;
export const MUSIC_LOOKAHEAD = 0.5;

export function musicGainTarget(playing: boolean, muted: boolean, ducked: boolean) {
  return !playing || muted ? 0 : ducked ? MUSIC_DUCKED_VOLUME : MUSIC_VOLUME;
}

export const isMuted = () => muted;
export function setMuted(value: boolean) {
  muted = value;
  updateMusicVolume();
}

function audioContext(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    return ctx;
  } catch {
    ctx = null;
    return null;
  }
}

/** Browsers only allow audio after a click or key press, so call this from one. */
export function unlock() {
  const audio = audioContext();
  if (audio) void audio.resume().catch(() => {});
}

function ensureMusicOutput(audio: AudioContext): GainNode {
  if (!musicOutput) {
    musicOutput = audio.createGain();
    musicOutput.gain.value = 0;
    musicOutput.connect(audio.destination);
  }
  return musicOutput;
}

function updateMusicVolume() {
  if (!ctx || !musicOutput) return;
  const at = ctx.currentTime;
  const gain = musicOutput.gain;
  gain.cancelScheduledValues(at);
  const target = musicGainTarget(musicPlaying, muted, musicDucked);
  gain.setTargetAtTime(target, at, target === 0 && !musicPlaying ? 0.008 : 0.035);
}

export function startMusic() {
  const audio = audioContext();
  if (!audio) return;
  ensureMusicOutput(audio);
  if (musicPlaying) return;

  musicPlaying = true;
  musicStartAt = audio.currentTime + MUSIC_LOOKAHEAD;
  nextMusicAt = musicStartAt;
  updateMusicVolume();
  if (audio.state === "suspended") void audio.resume().catch(() => {});
}

export function setMusicStage(stage: MusicStage) {
  musicStage = stage;
}

export function setMusicDucked(ducked: boolean) {
  musicDucked = ducked;
  updateMusicVolume();
}

/** Called from the game's animation frame to keep notes scheduled ahead of the audio clock. */
export function updateMusic() {
  if (!musicPlaying || !ctx || !musicOutput || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const fromAt = Math.max(nextMusicAt, now + 0.015);
  const untilAt = now + MUSIC_LOOKAHEAD;
  if (fromAt >= untilAt) return;

  for (const voice of scheduleMusic(ctx, musicOutput, musicStartAt, fromAt - musicStartAt, untilAt - musicStartAt, musicStage)) {
    musicVoices.add(voice);
    voice.onended = () => musicVoices.delete(voice);
  }
  nextMusicAt = untilAt;
}

export function stopMusic() {
  musicPlaying = false;
  if (!ctx || !musicOutput) return;

  const at = ctx.currentTime;
  const gain = musicOutput.gain;
  gain.cancelScheduledValues(at);
  gain.setTargetAtTime(0, at, 0.008);
  for (const voice of musicVoices) {
    try {
      voice.stop(at + 0.04);
    } catch {
      // The voice may already have ended.
    }
  }
  musicVoices.clear();
}

export function pauseAudio() {
  if (ctx?.state === "running") void ctx.suspend().catch(() => {});
}

export function resumeAudio() {
  if (ctx?.state === "suspended") void ctx.resume().catch(() => {});
}

function tone(from: number, to: number, at: number, length: number, type: OscillatorType, volume: number) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

function noise(length: number, cutoff: number, volume: number) {
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

const PITCH = [880, 1175, 1480, 1760];

export function chirp(bird: number, jammed: boolean) {
  if (jammed) return noise(0.45, 5200, 0.22);
  const p = PITCH[bird]!;
  tone(p, p * 1.35, 0, 0.09, "triangle", 0.16);
  tone(p * 1.2, p * 0.9, 0.1, 0.11, "triangle", 0.14);
}
export function hit(streak: number) {
  const base = 392 * 2 ** (Math.min(streak, 9) / 12);
  [1, 1.26, 1.5, 2].forEach((m, i) => tone(base * m, base * m, i * 0.06, 0.28, "triangle", 0.15));
}
export function miss() {
  noise(0.9, 420, 0.7);
  tone(150, 55, 0, 0.5, "sawtooth", 0.08);
}
export function banner() {
  tone(330, 660, 0, 0.25, "sine", 0.16);
}
