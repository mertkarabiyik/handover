/** Zamanı (ms) A'nın beat grid'ine göre vuruş konumuna çevirir. Grid dışını en yakın vuruş aralığıyla uzatır. */
export function beatAt(beatTimes: number[], t: number): number {
  const i = segment(beatTimes, t);
  const start = beatTimes[i]!;
  return i + 1 + (t - start) / (beatTimes[i + 1]! - start);
}

/** Verilen andaki vuruşun uzunluğu (ms). */
export function beatLength(beatTimes: number[], t: number): number {
  const i = segment(beatTimes, t);
  return beatTimes[i + 1]! - beatTimes[i]!;
}

function segment(beatTimes: number[], t: number): number {
  if (beatTimes.length < 2) throw new Error('Beat grid en az iki vuruş içermeli.');
  let i = 0;
  while (i < beatTimes.length - 2 && t >= beatTimes[i + 1]!) i++;
  return i;
}
