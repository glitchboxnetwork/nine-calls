export type Entry = { name: string; points: number; hits: number };
const KEY = "nine-calls.board.v1";
export const BOARD_SIZE = 9;

let memory: Entry[] = []; // used when the browser blocks storage

export function load(): Entry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(data)) memory = data.filter(isEntry);
  } catch {
    /* keep the list we have in memory */
  }
  return memory;
}

function isEntry(e: unknown): e is Entry {
  const x = e as Entry;
  return typeof x?.name === "string" && Number.isFinite(x.points) && Number.isFinite(x.hits);
}

function store(list: Entry[]) {
  memory = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage is off: the board lasts until the page closes */
  }
}

export function add(entry: Entry): Entry[] {
  store([...load(), entry].sort((a, b) => b.points - a.points).slice(0, BOARD_SIZE));
  return memory;
}

export const clear = () => store([]);
export const qualifies = (points: number) =>
  points > 0 && (load().length < BOARD_SIZE || points > load().at(-1)!.points);
