import { beatAt, beatLength } from './clock';
import type { Attempt, Control, Deck, Drill, Finding, Measure } from './types';

const LOW_CUT = 0.25;
const LOW_OPEN = 0.75;
const FADER_CLOSED = 0.05;
const FADER_OPEN = 0.95;

interface Point {
  t: number;
  beat: number;
  value: number;
}

export interface Track {
  start: number;
  points: Point[];
}

/** Bir kontrolün zaman çizgisi: başlangıç değeri ve kayıt bitene kadarki değişimler. */
export function track(attempt: Attempt, drill: Drill, deck: Deck, control: Control): Track {
  const end = drill.beats + 1 + drill.graceBeats;
  const points = attempt.events
    .filter((e) => e.deck === deck && e.control === control)
    .map((e) => ({ t: e.t, beat: beatAt(attempt.beatTimes, e.t), value: e.value }))
    .filter((p) => p.beat <= end)
    .sort((a, b) => a.t - b.t);
  return { start: attempt.initial[deck][control], points };
}

export function valueAt(tr: Track, beat: number): number {
  let value = tr.start;
  for (const p of tr.points) {
    if (p.beat > beat) break;
    value = p.value;
  }
  return value;
}

/** Kontrolün istenen konuma geçip orada kaldığı an. */
function settle(tr: Track, inTarget: (v: number) => boolean): Point | 'never' | 'already' {
  let inside = inTarget(tr.start);
  let entered: Point | null = null;
  for (const p of tr.points) {
    const now = inTarget(p.value);
    if (now && !inside) entered = p;
    inside = now;
  }
  if (!inside) return 'never';
  return entered ?? 'already';
}

const faderClosing = (tr: Track) => settle(tr, (v) => v <= FADER_CLOSED);

/** Deck'in fader'ı kapandıktan sonraki hareketler duyulmaz, sayılmaz. */
function audibleTrack(attempt: Attempt, drill: Drill, deck: Deck, control: Control): Track {
  const tr = track(attempt, drill, deck, control);
  const closed = faderClosing(track(attempt, drill, deck, 'fader'));
  if (typeof closed === 'string') return tr;
  return { ...tr, points: tr.points.filter((p) => p.t <= closed.t) };
}

export function runMeasure(m: Measure, attempt: Attempt, drill: Drill): Finding {
  const grid = attempt.beatTimes;

  const timing = (hit: Point | 'never' | 'already', target: number): Finding => {
    if (typeof hit === 'string') return { status: hit };
    const value = hit.beat - target;
    return { status: 'measured', value, error: Math.abs(value), beat: hit.beat, beatMs: beatLength(grid, hit.t) };
  };
  const syncIn = (from: number, to: number) =>
    attempt.sync.filter((s) => {
      const b = beatAt(grid, s.t);
      return b >= from && b < to;
    });

  switch (m.type) {
    case 'startTiming':
      return timing(settle(track(attempt, drill, 'B', 'play'), (v) => v > 0.5), m.beat);

    case 'lowCut':
      return timing(settle(audibleTrack(attempt, drill, m.deck, 'low'), (v) => v <= LOW_CUT), m.beat);

    case 'lowOpen':
      return timing(settle(audibleTrack(attempt, drill, m.deck, 'low'), (v) => v >= LOW_OPEN), m.beat);

    case 'faderClose':
      return timing(faderClosing(track(attempt, drill, m.deck, 'fader')), m.beat);

    case 'filterReach':
      return timing(settle(audibleTrack(attempt, drill, m.deck, 'filter'), (v) => v >= m.level), m.beat);

    case 'tempoDiff': {
      const samples = syncIn(m.from, m.to);
      if (samples.length === 0) return { status: 'never' };
      const diffs = samples.map((s) => s.bpmB - s.bpmA);
      return { status: 'measured', value: mean(diffs), error: mean(diffs.map(Math.abs)) };
    }

    case 'phase': {
      const samples = syncIn(m.from, m.to);
      if (samples.length === 0) return { status: 'never' };
      // Tek bir anlık sıçrama puanı belirlemesin diye en kötü %10 dışarıda kalır.
      const sorted = samples.map((s) => s.phaseMs).sort((a, b) => Math.abs(a) - Math.abs(b));
      const value = sorted[Math.ceil(sorted.length * 0.9) - 1]!;
      return { status: 'measured', value, error: Math.abs(value) };
    }

    case 'fadeLength': {
      const tr = track(attempt, drill, m.deck, 'fader');
      const closed = faderClosing(tr);
      if (typeof closed === 'string') return { status: closed };
      // Fader'ın tam açık konumdan son ayrıldığı an.
      let from: Point | null = null;
      let open = tr.start >= FADER_OPEN;
      for (const p of tr.points) {
        if (p.t > closed.t) break;
        const now = p.value >= FADER_OPEN;
        if (open && !now) from = p;
        open = now;
      }
      const value = from ? closed.beat - from.beat : closed.beat - 1;
      return { status: 'measured', value, error: Math.max(0, m.beats - value) };
    }

    case 'filterJump': {
      // Bir vuruş içinde high-pass yönündeki en büyük değişim.
      const tr = audibleTrack(attempt, drill, m.deck, 'filter');
      if (tr.points.length === 0) return { status: 'never' };
      const value = Math.max(0, ...tr.points.map((p) => p.value - valueAt(tr, p.beat - 1)));
      return { status: 'measured', value, error: value };
    }
  }
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}
