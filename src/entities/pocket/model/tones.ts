import type { Pocket } from './pocket';

/** How strong the accent is in each pocket, from the fullest one. */
const TONES = [0.72, 0.56, 0.42, 0.32, 0.24];
/** The rest share the last one. */
export const TONE_COUNT = TONES.length;

export const toneAt = (place: number) => TONES[Math.min(place, TONES.length - 1)];

export const byBalance = (pockets: Pocket[]) =>
  pockets.filter(({ status }) => status !== 'archived').sort((a, b) => b.balance - a.balance);

/** The tone of one pocket, the same on every screen, so it can be recognized without its name. */
export function toneOf(id: string, pockets: Pocket[] = []) {
  const place = byBalance(pockets).findIndex((pocket) => pocket.id === id);
  return toneAt(place === -1 ? 0 : place);
}
