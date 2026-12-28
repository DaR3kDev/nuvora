import { setPreferences, usePreferences } from './preferences';
import type { PocketLook } from './schema';

// The storage of the phone holds about 2 KB: a part of the id is enough to tell pockets apart, and
// the looks of the ones that no longer exist end up leaving.
const MAX_LOOKS = 24;
const lookKey = (pocketId: string) => pocketId.slice(0, 8);

const plain: PocketLook = {};
export const usePocketLook = (pocketId: string) =>
  usePreferences(({ pocketLooks }) => pocketLooks[lookKey(pocketId)] ?? plain);

export function setPocketLook(pocketId: string, changes: PocketLook) {
  const key = lookKey(pocketId);
  const { [key]: last, ...others } = usePreferences.getState().pocketLooks;
  const look = { ...last, ...changes };
  const looks = Object.entries(others);
  if (look.color || look.icon) looks.push([key, look]);
  setPreferences({ pocketLooks: Object.fromEntries(looks.slice(-MAX_LOOKS)) });
}
