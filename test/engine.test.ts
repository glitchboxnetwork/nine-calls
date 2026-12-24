import { test } from "node:test";
import assert from "node:assert/strict";
import { ROUNDS, apply, leader, makeGame, parseCode, randomCode, rng, roundMs, say, score } from "../src/engine.ts";

const codes = Array.from({ length: 1500 }, (_, i) => randomCode(rng(i)));

test("every game has nine fair rounds", () => {
  for (const code of codes) {
    const game = makeGame(code);
    assert.equal(game.length, ROUNDS);
    for (const r of game) {
      let storms: number[] = [0, 0, 0];
      for (const l of r.lines) {
        if (!l.jammed) storms = apply(storms, l.call);
        assert.ok(storms.every((n) => n >= 0), `${code}: negative storms`);
      }
      assert.deepEqual(storms, r.storms);
      assert.equal(leader(storms), r.answer);
    }
  }
});

test("jammed lines appear only in the last three calls, once each, and matter", () => {
  for (const code of codes) {
    for (const r of makeGame(code)) {
      assert.equal(r.lines.filter((l) => l.jammed).length, r.index >= 6 ? 1 : 0);
      if (r.index >= 6) {
        const believed = r.lines.reduce<number[]>((s, l) => apply(s, l.call), [0, 0, 0]);
        assert.notEqual(leader(believed), r.answer);
      }
    }
  }
});

test("always picking one island, or the last one named, is a losing plan", () => {
  const wins = [0, 0, 0];
  let last = 0;
  let total = 0;
  for (const code of codes) {
    for (const r of makeGame(code)) {
      total++;
      wins[r.answer]!++;
      const c = r.lines.at(-1)!.call;
      if ((c.kind === "move" ? c.to : c.at) === r.answer) last++;
    }
  }
  for (const w of wins) assert.ok(w / total > 0.28 && w / total < 0.39, `share ${w / total}`);
  assert.ok(last / total < 0.7, `last named wins ${last / total}`);
});

test("the same code gives the same game", () => {
  assert.deepEqual(makeGame("K7QX"), makeGame("K7QX"));
  assert.notDeepEqual(makeGame("K7QX"), makeGame("K7QY"));
});

test("a full game lasts 50 to 80 seconds at most", () => {
  for (const code of codes) {
    const s = makeGame(code).reduce((t, r) => t + roundMs(r), 0) / 1000;
    assert.ok(s > 50 && s < 80, `${s}`);
  }
});

test("scoring rewards speed and streaks, and a miss resets", () => {
  const r = makeGame("K7QX")[0]!;
  const slow = score(r, r.answer, roundMs(r), 0);
  const fast = score(r, r.answer, 0, 0);
  assert.equal(slow.points, 100);
  assert.equal(fast.points, 200);
  assert.equal(score(r, r.answer, 0, 5).points, 300);
  const wrong = ((r.answer + 1) % 3) as 0 | 1 | 2;
  assert.deepEqual(score(r, wrong, 0, 5), { pick: wrong, hit: false, ms: 0, points: 0, streak: 0 });
  assert.equal(score(r, null, roundMs(r), 5).hit, false);
});

test("codes and wording", () => {
  assert.equal(parseCode(" k7qx "), "K7QX");
  assert.equal(parseCode("K7Q"), null);
  assert.equal(parseCode("<b>1"), null);
  assert.equal(say({ kind: "move", n: 2, from: 0, to: 2 }), "2 left A for C");
});
