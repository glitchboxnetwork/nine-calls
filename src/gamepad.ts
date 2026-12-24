import type { Site } from "./engine.ts";

export type GamepadAction = { kind: "start" } | { kind: "pick"; site: Site };

const BUTTON_ACTIONS: readonly (GamepadAction | undefined)[] = [
  { kind: "start" },
  { kind: "pick", site: 2 }, // B picks island C
  { kind: "pick", site: 0 }, // X picks island A
  { kind: "pick", site: 1 }, // Y picks island B
];

/** Returns actions for newly pressed buttons on a standard-mapped gamepad. */
export function gamepadActions(mapping: string, buttons: readonly boolean[], previous: readonly boolean[] = []): GamepadAction[] {
  if (mapping !== "standard") return [];

  const actions: GamepadAction[] = [];
  for (let i = 0; i < BUTTON_ACTIONS.length; i++) {
    const action = BUTTON_ACTIONS[i];
    if (buttons[i] && !previous[i] && action) actions.push(action);
  }
  return actions;
}