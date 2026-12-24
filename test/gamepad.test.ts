import { test } from "node:test";
import assert from "node:assert/strict";
import { gamepadActions } from "../src/gamepad.ts";

const buttons = (...pressed: number[]) => Array.from({ length: 4 }, (_, i) => pressed.includes(i));

test("standard gamepad buttons map to start and island picks", () => {
  assert.deepEqual(gamepadActions("standard", buttons(0, 1, 2, 3)), [
    { kind: "start" },
    { kind: "pick", site: 2 },
    { kind: "pick", site: 0 },
    { kind: "pick", site: 1 },
  ]);
});

test("a held button triggers once and can trigger again after release", () => {
  const held = buttons(2);
  assert.deepEqual(gamepadActions("standard", held), [{ kind: "pick", site: 0 }]);
  assert.deepEqual(gamepadActions("standard", held, held), []);
  assert.deepEqual(gamepadActions("standard", buttons(), held), []);
  assert.deepEqual(gamepadActions("standard", held, buttons()), [{ kind: "pick", site: 0 }]);
});

test("unmapped buttons do not produce actions", () => {
  assert.deepEqual(gamepadActions("standard", [...buttons(), true]), []);
});

test("non-standard gamepad mappings do not produce actions", () => {
  assert.deepEqual(gamepadActions("xinput", buttons(1), buttons()), []);
});