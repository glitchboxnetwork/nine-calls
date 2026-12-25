import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/outfit/wght.css";
import "./style.css";
import { bird, fog, island, storm } from "./art.ts";
import * as board from "./board.ts";
import { drawCard } from "./card.ts";
import { gamepadActions } from "./gamepad.ts";
import {
  BIRDS, ROUNDS, SITES, SITE_NAMES, makeGame, parseCode, randomCode, roundMs, say, score,
  type Result, type Round, type Site,
} from "./engine.ts";
import * as sound from "./sound.ts";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $("app");
const field = $("field");
const bubble = $("bubble");
const birdRow = $("birds");
const timeBar = $("time").firstElementChild as HTMLElement;

const REVEAL_MS = 1900;
const BIRD_MOODS = ["panic", "cheer", "sleep", "deadpan"] as const;
const BANNER_MS = [1700, 2300, 2900];
const BANNERS = ["Most storms gets the shield", "Now the storms move", "Crackling line? Ignore that call"];
const IDLE_MS = 60_000; // a finished screen goes back to the title for the next visitor
const MISSED_BEFORE_RESET = 3; // the player has walked away

type Phase = "title" | "banner" | "calls" | "reveal" | "end";
let phase: Phase = "title";
let phaseStart = 0;
let code = "";
let rounds: Round[] = [];
let results: Result[] = [];
let line = -1;
let unanswered = 0;
let signed = false;

// ---------- build the scene once ----------
field.innerHTML = SITES.map(
  (s) => `<button type="button" class="site" data-site="${s}" aria-label="Island ${SITE_NAMES[s]}">
    <span class="sky"><span class="storms"></span>${fog}</span>${island(s)}<b>${SITE_NAMES[s]}</b></button>`,
).join("");
const sites = [...field.querySelectorAll<HTMLButtonElement>(".site")];
birdRow.innerHTML = Array.from({ length: BIRDS }, (_, i) => `<span class="bird bird--${BIRD_MOODS[i]}">${bird(i)}</span>`).join("");
const birds = [...birdRow.children] as HTMLElement[];
$("clouds").innerHTML = Array.from({ length: 6 }, (_, i) => `<span class="c${i}">${fog}</span>`).join("");
$("pips").innerHTML = "<i></i>".repeat(ROUNDS);
const pips = [...$("pips").children] as HTMLElement[];
const touch = matchMedia("(pointer: coarse)").matches;
const BASE_HINT = touch ? "Tap an island to call it" : "Click an island, or press 1, 2, 3";
let controllerConnected = false;

function showHint() {
  const controllerHint = controllerConnected ? " · Controller A starts; X/Y/B pick A/B/C" : "";
  $("hint").textContent = `${BASE_HINT}${controllerHint}`;
}

// ---------- screens ----------
function go(next: Phase) {
  if (next === "title" || next === "end") sound.stopMusic();
  phase = next;
  phaseStart = performance.now();
  app.dataset.phase = next;
  app.dataset.screen = next === "title" || next === "end" ? next : "game";
}

function speak(text: string, from: number | null, jammed = false) {
  sound.setMusicDucked(from !== null);
  bubble.textContent = text;
  bubble.classList.toggle("jammed", jammed);
  bubble.style.setProperty("--from", from === null ? "-1" : String(from));
  bubble.classList.toggle("tail", from !== null);
  bubble.classList.remove("pop");
  void bubble.offsetWidth; // restart the animation
  bubble.classList.add("pop");
  birds.forEach((b, i) => b.classList.toggle("talking", i === from));
}

function react(hit: boolean) {
  birdRow.removeAttribute("data-reaction");
  void birdRow.offsetWidth;
  birdRow.dataset.reaction = hit ? "right" : "wrong";
}

function resetSites() {
  for (const s of sites) {
    s.className = "site";
    s.querySelector(".storms")!.innerHTML = "";
  }
}

function showTitle() {
  go("title");
  birdRow.removeAttribute("data-reaction");
  app.dataset.stage = "0";
  resetSites();
  speak("", null);
  showHint();
  $<HTMLInputElement>("code").value = "";
  const top = board.load()[0];
  $("best").textContent = top ? `Top score: ${top.name}, ${top.points.toLocaleString("en")}` : "";
}

function start(withCode?: string) {
  sound.unlock();
  sound.startMusic();
  birdRow.removeAttribute("data-reaction");
  (document.activeElement as HTMLElement | null)?.blur(); // so 1, 2, 3 reach the game, not a text box
  code = withCode ?? randomCode();
  rounds = makeGame(code);
  results = [];
  unanswered = 0;
  signed = false;
  pips.forEach((p) => (p.className = ""));
  showPoints();
  prepare();
}

function showPoints() {
  $("points").textContent = `${results.reduce((t, r) => t + r.points, 0).toLocaleString("en")} pts`;
  const streak = results.at(-1)?.streak ?? 0;
  $("streak").textContent = streak > 1 ? `${streak} in a row` : "";
}

function prepare() {
  const r = rounds[results.length]!;
  sound.setMusicStage(r.stage);
  birdRow.removeAttribute("data-reaction");
  resetSites();
  timeBar.style.transform = "scaleX(1)";
  app.dataset.stage = String(r.stage);
  pips[r.index]!.className = "now";
  if (r.index % 3 === 0) {
    go("banner");
    speak(BANNERS[r.stage]!, null);
    sound.banner();
  } else listen();
}

function listen() {
  line = -1;
  go("calls");
}

function call(pick: Site | null) {
  if (phase !== "calls") return;
  const r = rounds[results.length]!;
  const result = score(r, pick, Math.min(performance.now() - phaseStart, roundMs(r)), results.at(-1)?.streak ?? 0);
  results.push(result);
  unanswered = pick === null ? unanswered + 1 : 0;
  pips[r.index]!.className = result.hit ? "hit" : "miss";
  go("reveal");

  sites.forEach((s, i) => {
    s.classList.add("open");
    if (i === pick) s.classList.add(result.hit ? "saved" : "wasted");
    if (i === r.answer) s.classList.add("answer");
    s.querySelector(".storms")!.innerHTML = storm.repeat(r.storms[i as Site]);
  });
  const where = SITE_NAMES[r.answer];
  react(result.hit);
  if (result.hit) speak(`Good call! +${result.points}`, null);
  else speak(pick === null ? `Too slow, it was ${where}` : `It was ${where}`, null);
  if (result.hit) sound.hit(result.streak);
  else sound.miss();
  showPoints();
}

function afterReveal() {
  if (unanswered >= MISSED_BEFORE_RESET) showTitle();
  else if (results.length === ROUNDS) finish();
  else prepare();
}

function finish() {
  go("end");
  const points = results.reduce((t, r) => t + r.points, 0);
  $("sign").hidden = !board.qualifies(points);
  $<HTMLInputElement>("initials").value = "";
  showBoard();
  void drawCard($<HTMLCanvasElement>("card"), rounds, results, code);
  $("again").focus({ preventScroll: true });
}

function showBoard(mine?: board.Entry) {
  $("board").replaceChildren(
    ...board.load().map((e) => {
      const li = document.createElement("li");
      li.classList.toggle("mine", e === mine);
      const name = document.createElement("span");
      name.textContent = e.name;
      const pts = document.createElement("b");
      pts.textContent = e.points.toLocaleString("en");
      li.append(name, pts);
      return li;
    }),
  );
}

// ---------- clock ----------
const previousGamepadButtons = new Map<number, boolean[]>();

function pollGamepads() {
  if (typeof navigator.getGamepads !== "function") return;
  const seen = new Set<number>();
  let connected = false;
  for (const gamepad of navigator.getGamepads()) {
    if (!gamepad) continue;
    if (gamepad.connected && gamepad.mapping === "standard") connected = true;
    seen.add(gamepad.index);
    const buttons = gamepad.buttons.map((button) => button.pressed);
    const previous = previousGamepadButtons.get(gamepad.index) ?? [];
    previousGamepadButtons.set(gamepad.index, buttons);
    for (const action of gamepadActions(gamepad.mapping, buttons, previous)) {
      if (action.kind === "start") {
        if (phase === "title") start(linked ?? undefined);
        else if (phase === "end") start();
      } else if (phase === "calls") call(action.site);
    }
  }
  for (const index of previousGamepadButtons.keys()) {
    if (!seen.has(index)) previousGamepadButtons.delete(index);
  }
  if (connected !== controllerConnected) {
    controllerConnected = connected;
    if (phase === "title") showHint();
  }
}

function frame(now: number) {
  requestAnimationFrame(frame);
  pollGamepads();
  sound.updateMusic();
  const t = now - phaseStart;
  if (phase === "banner" && t > BANNER_MS[rounds[results.length]!.stage]!) listen();
  else if (phase === "reveal" && t > REVEAL_MS) afterReveal();
  else if (phase === "end" && t > IDLE_MS) showTitle();
  else if (phase === "calls") {
    const r = rounds[results.length]!;
    timeBar.style.transform = `scaleX(${Math.max(0, 1 - t / roundMs(r))})`;
    const due = Math.min(Math.floor(Math.max(0, t) / r.lineMs), r.lines.length);
    if (due !== line) {
      line = due;
      const l = r.lines[due];
      if (l) {
        speak(say(l.call), l.bird, l.jammed);
        sound.chirp(l.bird, l.jammed);
      } else speak("Your call!", null);
    }
    if (t >= roundMs(r)) call(null);
  }
}
requestAnimationFrame(frame);

// Pause the clock while the tab is hidden, so nobody loses a call they couldn't see.
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    hiddenAt = performance.now();
    sound.pauseAudio();
  } else {
    phaseStart += performance.now() - hiddenAt;
    sound.resumeAudio();
  }
});

// ---------- input ----------
// pointerdown, not click: the score depends on speed.
sites.forEach((s, i) => {
  s.addEventListener("pointerdown", () => call(i as Site));
  s.addEventListener("click", () => call(i as Site)); // Enter or Space on a focused island
});
const linked = parseCode(new URLSearchParams(location.search).get("code"));
$("play").addEventListener("click", () => start(linked ?? undefined));
$("join").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = parseCode($<HTMLInputElement>("code").value);
  if (typed) start(typed);
  else $("hint").textContent = "That code doesn't look right. It's the 4 characters on the card.";
});
$("again").addEventListener("click", () => start());
$("same").addEventListener("click", () => start(code));
$("mute").addEventListener("click", toggleMute);

function toggleMute() {
  sound.setMuted(!sound.isMuted());
  $("mute").textContent = sound.isMuted() ? "Sound off" : "Sound on";
  $("mute").setAttribute("aria-pressed", String(sound.isMuted()));
}

const KEYS: Record<string, Site> = { "1": 0, "2": 1, "3": 2, a: 0, b: 1, c: 2, ArrowLeft: 0, ArrowUp: 1, ArrowDown: 1, ArrowRight: 2 };
addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) {
    phaseStart = performance.now(); // typing keeps the end screen open
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const site = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (site !== undefined && app.dataset.screen === "game") {
    e.preventDefault();
    call(site);
  } else if ((e.key === "Enter" || e.key === " ") && phase === "title" && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    start(linked ?? undefined);
  } else if (e.key === "Escape") showTitle();
  else if (e.key.toLowerCase() === "m") toggleMute();
  else if (e.key === "Delete" && e.shiftKey && phase === "title") {
    board.clear(); // for booth staff, between days
    showTitle();
  }
});

$("sign").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $<HTMLInputElement>("initials").value.trim().toUpperCase();
  if (signed || !name) return;
  signed = true;
  const entry = { name, points: results.reduce((t, r) => t + r.points, 0), hits: results.filter((r) => r.hit).length };
  board.add(entry);
  $("sign").hidden = true;
  showBoard(entry);
  $("again").focus({ preventScroll: true });
});

// Embedded previews block downloads, so only offer the button on the game's own page.
$("save").hidden = window.self !== window.top;
$("save").addEventListener("click", () => {
  $<HTMLCanvasElement>("card").toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nine-calls-${code}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });
});

showTitle();
