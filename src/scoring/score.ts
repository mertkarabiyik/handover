import { beatAt } from './clock';
import { explain, explainInvalid } from './explain.tr';
import { runMeasure, track, valueAt } from './measure';
import type { Attempt, Criterion, CriterionScore, Drill, DrillResult, InvalidReason, Tolerance } from './types';

const GOOD_SCORE = 80;
const MIN_SYNC_COVERAGE = 0.8;

export function toleranceScore(error: number, { full, good, zero }: Tolerance): number {
  if (error <= full) return 100;
  if (error <= good) return 100 - ((100 - GOOD_SCORE) * (error - full)) / (good - full);
  if (error < zero) return (GOOD_SCORE * (zero - error)) / (zero - good);
  return 0;
}

export function scoreAttempt(drill: Drill, attempt: Attempt): DrillResult {
  const reason = invalidReason(drill, attempt);
  if (reason) return { ok: false, reason, note: explainInvalid(reason) };

  const criteria = drill.criteria.map((c) => scoreCriterion(c, drill, attempt));
  const total = drill.criteria.reduce((sum, c, i) => sum + c.weight * criteria[i]!.score, 0);
  return { ok: true, total: Math.round(total), criteria };
}

function scoreCriterion(c: Criterion, drill: Drill, attempt: Attempt): CriterionScore {
  const results = c.measures.map((m) => {
    const finding = runMeasure(m, attempt, drill);
    const raw = finding.status === 'measured' ? toleranceScore(finding.error, m.tolerance) : 0;
    // Tam puan yalnızca gerçekten tolerans içindeyse 100 görünsün.
    const score = raw === 100 ? 100 : Math.min(99, Math.round(raw));
    return { raw, score, note: explain(m, finding, score) };
  });
  const worst = results.reduce((a, b) => (b.raw < a.raw ? b : a));
  return { id: c.id, title: c.title, score: worst.score, note: worst.note };
}

function invalidReason(drill: Drill, attempt: Attempt): InvalidReason | null {
  // Tempo/faz ölçülen vuruşların çoğunda ses motorundan veri gelmiş olmalı.
  const seen = new Set(attempt.sync.map((s) => Math.floor(beatAt(attempt.beatTimes, s.t))));
  for (const m of drill.criteria.flatMap((c) => c.measures)) {
    if (m.type !== 'tempoDiff' && m.type !== 'phase') continue;
    let covered = 0;
    for (let b = m.from; b < m.to; b++) if (seen.has(b)) covered++;
    if (covered < MIN_SYNC_COVERAGE * (m.to - m.from)) return 'noSync';
  }
  if (valueAt(track(attempt, drill, 'B', 'fader'), drill.audibleAtBeat) < 0.5) return 'bNotAudible';
  return null;
}
