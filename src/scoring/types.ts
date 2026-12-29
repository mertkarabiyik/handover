export type Deck = 'A' | 'B';

/**
 * Kontrol değerleri donanımdan bağımsızdır; MIDI katmanı bu aralıklara çevirir:
 * low: 0 kapalı, 1 nötr (orta konum ve üstü). fader: 0 kapalı, 1 açık.
 * filter: -1 low-pass, 0 nötr, 1 high-pass. play: 0 duruyor, 1 çalıyor.
 */
export type Control = 'low' | 'fader' | 'filter' | 'play';

export interface ControlEvent {
  t: number;
  deck: Deck;
  control: Control;
  value: number;
}

/** Ses motorundan düzenli aralıklarla gelir. phaseMs: B'nin beat'i A'nınkinden kaç ms sonra (+) ya da önce (-) duyuluyor. */
export interface SyncSample {
  t: number;
  bpmA: number;
  bpmB: number;
  phaseMs: number;
}

export type DeckState = Record<Control, number>;

export interface Attempt {
  /** A'nın vuruşlarının duyulduğu anlar (ms); ilk eleman drill'in 1. vuruşu. En az iki vuruş. */
  beatTimes: number[];
  /** Kayıt başladığında kontrollerin konumu. */
  initial: Record<Deck, DeckState>;
  events: ControlEvent[];
  sync: SyncSample[];
}

/** Sapma full'e kadar 100, good'da 80, zero ve sonrasında 0 puan; aralar doğrusal. */
export interface Tolerance {
  full: number;
  good: number;
  zero: number;
}

/** beat, from ve to 1 tabanlıdır; 33, 32. vuruşun bittiği andır. */
export type Measure = { tolerance: Tolerance } & (
  | { type: 'startTiming'; beat: number }
  | { type: 'tempoDiff'; from: number; to: number }
  | { type: 'phase'; from: number; to: number }
  | { type: 'lowCut' | 'lowOpen' | 'faderClose'; deck: Deck; beat: number }
  | { type: 'fadeLength'; deck: Deck; beats: number }
  | { type: 'filterReach'; deck: Deck; level: number; beat: number }
  | { type: 'filterJump'; deck: Deck }
);

export interface Criterion {
  id: string;
  title: string;
  weight: number;
  /** Ölçütün puanı en kötü ölçümün puanıdır; açıklama da o ölçümden gelir. */
  measures: Measure[];
}

export interface Drill {
  id: string;
  level: number;
  title: string;
  beats: number;
  /** Geç biten hareketleri ölçebilmek için drill sonrasında kayda devam edilen vuruş sayısı. */
  graceBeats: number;
  /** B'nin fader'ı bu vuruşta açık değilse deneme puanlanmaz. */
  audibleAtBeat: number;
  steps: string[];
  criteria: Criterion[];
}

/** Ölçüm sonucu. Zamanlamada value işaretlidir: eksi erken, artı geç. */
export type Finding =
  | { status: 'measured'; value: number; error: number; beat?: number; beatMs?: number }
  | { status: 'never' }
  | { status: 'already' };

export interface CriterionScore {
  id: string;
  title: string;
  score: number;
  note: string;
}

export type InvalidReason = 'noSync' | 'bNotAudible';

export type DrillResult =
  | { ok: true; total: number; criteria: CriterionScore[] }
  | { ok: false; reason: InvalidReason; note: string };
