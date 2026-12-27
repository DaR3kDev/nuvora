const KEY = 'nuvora.preferences';

export const readSaved = () => globalThis.localStorage?.getItem(KEY) ?? null;
export const writeSaved = (value: string) => globalThis.localStorage?.setItem(KEY, value);
