/**
 * Tempo of a scene: the animation plays `tempo` times as fast (2 = twice as fast, 0.5 = half as fast).
 *
 * In content.json the scene keeps the numbers as they play – dur, stops, captions[].at and the jump lists (skip,
 * autoSkip, noSkip) are already converted – so the presenter, PDF, PowerPoint and video need not know about it. The
 * scene code counts in its own, natural frames; `base` keeps the natural dur, stops and caption times, so that going
 * back to 1× gives exactly the old numbers. The runtime (Series) hands the scene its natural numbers and a clock that
 * runs `tempo` times as fast.
 */
export type TempoBase = {dur: number; stops: number[]; at: number[]};
export type Timed = {
  dur: number;
  stops: number[];
  captions?: {at: number; text: string}[];
  /** spoken text per section; `at` is a section start (0 or a stop) and converts like the stops */
  narration?: {at: number; text: string}[];
  skip?: number[];
  autoSkip?: number[];
  noSkip?: number[];
  tempo?: number;
  base?: TempoBase;
};

export const TEMPO_MIN = 0.25;
export const TEMPO_MAX = 4;

/** Natural frame of a frame as played: the stored natural value if it still fits, otherwise converted back. */
const natural = (x: number, t: number, known: number[] = []) => known.find((b) => Math.round(b / t) === x) ?? Math.round(x * t);

/** The scene with its natural numbers (as the scene code counts), without tempo. */
export function naturalScene<T extends Timed>(c: T): T {
  const t = c.tempo ?? 1;
  if (t === 1) return c;
  const b = c.base ?? {dur: 0, stops: [], at: []};
  const stop = (x: number) => (x === 0 ? 0 : natural(x, t, b.stops));
  const list = (xs?: number[]) => (xs ? xs.map(stop) : undefined);
  const out: T = {
    ...c,
    dur: natural(c.dur, t, [b.dur]),
    stops: c.stops.map(stop),
    captions: c.captions?.map((cap) => ({...cap, at: natural(cap.at, t, b.at)})),
    narration: c.narration?.map((n) => ({...n, at: stop(n.at)})),
    skip: list(c.skip),
    autoSkip: list(c.autoSkip),
    noSkip: list(c.noSkip),
  };
  for (const k of ['skip', 'autoSkip', 'noSkip', 'captions', 'narration'] as const) if (out[k] === undefined) delete out[k];
  delete out.tempo;
  delete out.base;
  return out;
}

/** Sets the tempo of a scene (changes it in place): all numbers are converted from the natural ones. */
export function setTempo<T extends Timed>(c: T, tempo: number) {
  const t = Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(tempo * 100) / 100));
  const n = naturalScene(c);
  Object.assign(c, n);
  if (!('captions' in n)) delete c.captions;
  if (!('narration' in n)) delete c.narration;
  for (const k of ['skip', 'autoSkip', 'noSkip'] as const) if (!(k in n)) delete c[k];
  delete c.tempo;
  delete c.base;
  if (Math.abs(t - 1) < 0.001) return;
  const dur = Math.max(10, Math.round(n.dur / t));
  const play = (x: number) => Math.min(dur - 1, Math.round(x / t));
  c.tempo = t;
  c.base = {dur: n.dur, stops: [...n.stops], at: (n.captions ?? []).map((x) => x.at)};
  c.dur = dur;
  c.stops = [...new Set(n.stops.map(play))].filter((x) => x > 0);
  if (n.captions) c.captions = n.captions.map((cap) => ({...cap, at: Math.max(0, play(cap.at))}));
  for (const k of ['skip', 'autoSkip', 'noSkip'] as const) if (n[k]) c[k] = [...new Set(n[k]!.map((x) => (x === 0 ? 0 : play(x))))];
  if (n.narration) c.narration = n.narration.map((x) => ({...x, at: x.at === 0 ? 0 : play(x.at)}));
}
