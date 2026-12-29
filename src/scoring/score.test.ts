import { describe, expect, it } from 'vitest';
import { drills, getDrill } from '../curriculum';
import { beatAt } from './clock';
import { scoreAttempt, toleranceScore } from './score';
import type { Attempt, Control, Deck, DrillResult } from './types';

const BEAT_MS = 60000 / 128;
const at = (beat: number) => (beat - 1) * BEAT_MS;

type Move = [beat: number, deck: Deck, control: Control, value: number];

function ramp(deck: Deck, control: Control, b0: number, v0: number, b1: number, v1: number): Move[] {
  const n = Math.max(1, Math.round((b1 - b0) * 8));
  return Array.from({ length: n + 1 }, (_, i): Move => [b0 + ((b1 - b0) * i) / n, deck, control, v0 + ((v1 - v0) * i) / n]);
}

function attempt(moves: Move[], opts: { bpmDiff?: number; phaseMs?: number; from?: number; to?: number } = {}): Attempt {
  const { bpmDiff = 0, phaseMs = 0, from = 1, to = 65 } = opts;
  const sync = [];
  for (let b = from; b < to; b += 0.5) sync.push({ t: at(b), bpmA: 128, bpmB: 128 + bpmDiff, phaseMs });
  return {
    beatTimes: Array.from({ length: 80 }, (_, i) => i * BEAT_MS),
    initial: {
      A: { low: 1, fader: 1, filter: 0, play: 1 },
      B: { low: 0, fader: 1, filter: 0, play: 0 },
    },
    events: moves.map(([b, deck, control, value]) => ({ t: at(b), deck, control, value })),
    sync,
  };
}

function part(r: DrillResult, id: string) {
  if (!r.ok) throw new Error(r.note);
  return r.criteria.find((c) => c.id === id)!;
}

const swap = (a = 17, b = a): Move[] => [[a, 'A', 'low', 0], [b, 'B', 'low', 1]];
const fade = ramp('A', 'fader', 17, 1, 33, 0);
const start: Move[] = [[1, 'B', 'play', 1]];

describe('müfredat', () => {
  it.each(drills)('$id: ağırlıklar 1 eder, toleranslar artan sırada', (d) => {
    expect(d.criteria.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1);
    for (const m of d.criteria.flatMap((c) => c.measures)) {
      expect(m.tolerance.full).toBeLessThan(m.tolerance.good);
      expect(m.tolerance.good).toBeLessThan(m.tolerance.zero);
    }
  });
});

describe('temel hesaplar', () => {
  it('tolerans eğrisi 100, 80 ve 0 noktalarından geçer', () => {
    const t = { full: 1, good: 3, zero: 11 };
    expect([0, 1, 2, 3, 7, 11, 50].map((e) => toleranceScore(e, t))).toEqual([100, 100, 90, 80, 40, 0, 0]);
  });
  it('değişen tempoda ve grid dışında vuruşu bulur', () => {
    const grid = [0, 500, 900];
    expect(beatAt(grid, 700)).toBe(2.5);
    expect(beatAt(grid, -250)).toBe(0.5);
    expect(beatAt(grid, 1300)).toBe(4);
  });
});

describe('bass swap', () => {
  const drill = getDrill('bass-swap');
  const run = (moves: Move[], opts = {}) => scoreAttempt(drill, attempt([...start, ...moves], opts));

  it('kusursuz geçiş 100 alır', () => {
    expect(run([...swap(), ...fade])).toMatchObject({ ok: true, total: 100 });
  });
  it('3 vuruş erken swap yalnızca bası düşürür ve nedenini söyler', () => {
    const r = run([...swap(14), ...fade]);
    expect(part(r, 'bass')).toMatchObject({ score: 53, note: 'A\'nın basını 3 vuruş erken kapattın; 17. vuruşu bekle.' });
    expect(part(r, 'beatmatch').score).toBe(100);
    expect(part(r, 'exit').score).toBe(100);
  });
  it('yarım vuruştan küçük sapma ms olarak yazılır', () => {
    expect(part(run([...swap(17.2), ...fade]), 'bass').note).toBe('A\'nın basını 94 ms geç kapattın; 17. vuruşa hazır ol.');
  });
  it('yalnızca B geç açılırsa açıklama B\'yi gösterir', () => {
    expect(part(run([...swap(17, 19), ...fade]), 'bass').note).toBe('B\'nin basını 2 vuruş geç açtın; 17. vuruşa hazır ol.');
  });
  it('hiç yapılmayan hareket 0 alır', () => {
    const r = run([[17, 'B', 'low', 1]]);
    expect(part(r, 'bass')).toMatchObject({ score: 0, note: 'A\'nın Low\'unu kapatmadın; 17. vuruşta kapat.' });
    expect(part(r, 'exit').score).toBe(0);
  });
  it('geri alınan erken hareket yerine kalıcı olan sayılır', () => {
    const r = run([[10, 'A', 'low', 0], [11, 'A', 'low', 1], ...swap(), ...fade]);
    expect(part(r, 'bass').score).toBe(100);
  });
  it('A kapandıktan sonra EQ\'yu sıfırlamak ceza değildir', () => {
    expect(run([...swap(), ...fade, [35, 'A', 'low', 1]])).toMatchObject({ total: 100 });
  });
  it('fader\'ı bir anda kapatmak çıkışı düşürür', () => {
    const r = run([...swap(), ...ramp('A', 'fader', 31, 1, 33, 0)]);
    expect(part(r, 'exit').score).toBeLessThan(20);
    expect(part(r, 'exit').note).toContain('daha yavaş indir');
  });
  it('kayan beat beatmatch puanını düşürür', () => {
    const r = run([...swap(), ...fade], { phaseMs: 40 });
    expect(part(r, 'beatmatch')).toMatchObject({ score: 64, note: 'B 40 ms\'ye kadar geride kaldı; jog ile hafifçe ileri it.' });
  });
  it('B duyulmuyorsa ya da ölçüm yoksa puan vermez', () => {
    expect(run([[2, 'B', 'fader', 0], ...swap(), ...fade])).toMatchObject({ ok: false, reason: 'bNotAudible' });
    expect(run([...swap(), ...fade], { from: 20 })).toMatchObject({ ok: false, reason: 'noSync' });
  });
});

describe('beatmatch', () => {
  const drill = getDrill('beatmatch');
  it('kusursuz deneme 100 alır', () => {
    expect(scoreAttempt(drill, attempt(start))).toMatchObject({ total: 100 });
  });
  it('ilk 32 vuruştaki ayarlama ölçülmez', () => {
    const a = attempt(start);
    a.sync.forEach((s) => { if (beatAt(a.beatTimes, s.t) < 33) { s.phaseMs = 150; s.bpmB = 131; } });
    expect(scoreAttempt(drill, a)).toMatchObject({ total: 100 });
  });
  it('tempo farkı ve yönü açıklanır', () => {
    const r = scoreAttempt(drill, attempt(start, { bpmDiff: 0.2 }));
    expect(part(r, 'tempo')).toMatchObject({ score: 80, note: 'Tempo farkı ortalama 0,20 BPM; B\'yi biraz yavaşlat.' });
  });
  it('phrase başından bir vuruş önce başlatmak yakalanır', () => {
    const r = scoreAttempt(drill, attempt([[0, 'B', 'play', 1]]));
    expect(part(r, 'start').note).toBe('B\'yi 1 vuruş erken başlattın; 1. vuruşta bas.');
  });
});

describe('filtre', () => {
  const drill = getDrill('filter');
  const open: Move[] = [[17, 'B', 'low', 1]];
  const run = (moves: Move[]) => scoreAttempt(drill, attempt([...start, ...open, ...fade, ...moves]));

  it('16 vuruşa yayılan filtre 100 alır; A sustuktan sonra sıfırlamak serbest', () => {
    expect(run([...ramp('A', 'filter', 1, 0, 17, 0.75), [34, 'A', 'filter', 0]])).toMatchObject({ total: 100 });
  });
  it('filtreyi bir anda açmak yakalanır', () => {
    expect(part(run([[17, 'A', 'filter', 0.75]]), 'sweep')).toMatchObject({ score: 0, note: 'Filtre bir vuruşta %75 sıçradı; daha eşit çevir.' });
  });
  it('low-pass yönü hedefe ulaşmış sayılmaz', () => {
    expect(part(run(ramp('A', 'filter', 1, 0, 17, -0.8)), 'sweep').note).toContain('high-pass');
  });
});
