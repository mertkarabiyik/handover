import type { Drill } from '../scoring/types';
import raw from './drills.json';

export const drills = raw as Drill[];

export function getDrill(id: string): Drill {
  const drill = drills.find((d) => d.id === id);
  if (!drill) throw new Error(`Bilinmeyen drill: ${id}`);
  return drill;
}
