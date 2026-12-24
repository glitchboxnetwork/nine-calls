// Game rules. No DOM in here, so everything can be tested with plain Node.

export type Site = 0 | 1 | 2;
export const SITES: readonly Site[] = [0, 1, 2];
export const SITE_NAMES = ["A", "B", "C"] as const;
export const ROUNDS = 9;
export const BIRDS = 4;

export type Call =
  | { kind: "spot"; n: number; at: Site }
  | { kind: "move"; n: number; from: Site; to: Site }
  | { kind: "clear"; at: Site };

/** One line of comms. A `jammed` line is wrong and must be ignored. */
export type Line = { bird: number; jammed: boolean; call: Call };

export type Round = {
  index: number;
  stage: 0 | 1 | 2;
  lines: Line[];
  /** Real number of storms at each island once every line is in. */
  storms: [number, number, number];
  answer: Site;
  /** Time each line stays on screen, then the time left to answer after the last one. */
  lineMs: number;
  graceMs: number;
};

export type Rng = () => number;

/** mulberry32: small seeded generator, so one code always gives the same nine calls. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;

export function randomCode(random: Rng = Math.random): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_CHARS[Math.floor(random() * CODE_CHARS.length)];
  return code;
}

/** Returns a clean code, or null when the text isn't one. */
export function parseCode(text: string | null): string | null {
  const code = (text ?? "").trim().toUpperCase();
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_CHARS.includes(c)) ? code : null;
}

export function seedFrom(code: string): number {
  let h = 2166136261;
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export function apply(storms: readonly number[], call: Call): [number, number, number] {
  const next: [number, number, number] = [storms[0]!, storms[1]!, storms[2]!];
  if (call.kind === "spot") next[call.at] += call.n;
  else if (call.kind === "clear") next[call.at] = 0;
  else {
    next[call.from] -= call.n;
    next[call.to] += call.n;
  }
  return next;
}

/** The island with the most storms, or null on a tie. */
export function leader(storms: readonly number[]): Site | null {
  const top = Math.max(...storms);
  const at = SITES.filter((s) => storms[s] === top);
  return top > 0 && at.length === 1 ? at[0]! : null;
}

const STAGES = [
  { lines: [3, 3, 3], moves: 0, jammed: 0, lineMs: 1350, graceMs: 2600 },
  { lines: [3, 4, 4], moves: 1, jammed: 0, lineMs: 1250, graceMs: 2400 },
  { lines: [4, 5, 5], moves: 1, jammed: 1, lineMs: 1150, graceMs: 2200 },
] as const;

export function makeGame(code: string): Round[] {
  const random = rng(seedFrom(code));
  return Array.from({ length: ROUNDS }, (_, i) => makeRound(i, random));
}

export function makeRound(index: number, random: Rng): Round {
  const stage = Math.floor(index / 3) as 0 | 1 | 2;
  // Draw rounds until one is fair and interesting. Most stages need a handful of tries.
  for (let tries = 0; tries < 5000; tries++) {
    const round = draftRound(index, stage, random);
    if (round) return round;
  }
  throw new Error(`No playable round found for call ${index + 1}`);
}

function draftRound(index: number, stage: 0 | 1 | 2, random: Rng): Round | null {
  const rules = STAGES[stage];
  const int = (lo: number, hi: number) => lo + Math.floor(random() * (hi - lo + 1));
  const site = () => int(0, 2) as Site;
  const count = rules.lines[index % 3]!;
  const jammedAt = rules.jammed ? int(1, count - 1) : -1;

  let storms: [number, number, number] = [0, 0, 0];
  let believed = storms; // what you'd think if you trusted the jammed line
  let leadChanges = 0;
  let changes = 0;
  let lead: Site | null = null;
  let bird = -1;
  const lines: Line[] = [];

  for (let i = 0; i < count; i++) {
    bird = (bird + int(1, BIRDS - 1)) % BIRDS; // never the same bird twice in a row
    if (i === jammedAt) {
      const call: Call = { kind: "spot", n: int(2, 4), at: site() };
      lines.push({ bird, jammed: true, call });
      believed = apply(believed, call);
      continue;
    }
    const held = SITES.filter((s) => storms[s]! > 0);
    let call: Call;
    if (stage > 0 && i >= 2 && held.length && random() < 0.65) {
      const from = held[int(0, held.length - 1)]!;
      if (random() < 0.3) call = { kind: "clear", at: from };
      else {
        const to = ((from + int(1, 2)) % 3) as Site;
        call = { kind: "move", n: int(1, storms[from]!), from, to };
      }
      changes++;
    } else {
      call = { kind: "spot", n: int(1, 3), at: site() };
    }
    storms = apply(storms, call);
    believed = apply(believed, call);
    lines.push({ bird, jammed: false, call });
    const now = leader(storms);
    if (now !== null) {
      if (lead !== null && now !== lead) leadChanges++;
      lead = now;
    }
  }

  const answer = leader(storms);
  if (answer === null) return null;
  if (changes < rules.moves) return null;
  if (stage > 0 && leadChanges === 0) return null;
  if (stage === 0 && storms.filter((n) => n > 0).length < 2) return null;
  if (rules.jammed && leader(believed) === answer) return null; // the bad line has to matter
  return { index, stage, lines, storms, answer, lineMs: rules.lineMs, graceMs: rules.graceMs };
}

export const roundMs = (r: Round) => r.lines.length * r.lineMs + r.graceMs;

export type Result = { pick: Site | null; hit: boolean; ms: number; points: number; streak: number };

/** 100 for the right island, up to 100 more for speed, then 10% extra per call in the streak. */
export function score(round: Round, pick: Site | null, ms: number, streakBefore: number): Result {
  const total = roundMs(round);
  const hit = pick === round.answer;
  if (!hit) return { pick, hit, ms, points: 0, streak: 0 };
  const left = Math.max(0, Math.min(1, 1 - ms / total));
  const points = Math.round((100 + 100 * left) * (1 + 0.1 * streakBefore));
  return { pick, hit, ms, points, streak: streakBefore + 1 };
}

export function title(hits: number): string {
  if (hits === 9) return "Perfect nine";
  if (hits >= 7) return "Shotcaller";
  if (hits >= 5) return "Good ears";
  if (hits >= 3) return "Light drizzle";
  return "Head in the clouds";
}

export function say(call: Call): string {
  if (call.kind === "spot") return `${call.n} at ${SITE_NAMES[call.at]}`;
  if (call.kind === "clear") return `${SITE_NAMES[call.at]} is clear`;
  return `${call.n} left ${SITE_NAMES[call.from]} for ${SITE_NAMES[call.to]}`;
}
