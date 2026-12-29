import type { Face } from './faces';

/** What the phone shows. Without amounts: it can appear on the locked screen. */
export type Notice = {
  title: string;
  body: string;
  face: Face;
  /** The screen it opens, as in `navigation/linking.ts`. */
  path: string;
};

export type ScheduledNotice = Notice & { date: Date };
