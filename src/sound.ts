// Short synth sounds, so there are no audio files to license.

let ctx: AudioContext | null = null;
let muted = false;

export const isMuted = () => muted;
export function setMuted(value: boolean) {
  muted = value;
}

/** Browsers only allow audio after a click or key press, so call this from one. */
export function unlock() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch {
    ctx = null;
  }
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
