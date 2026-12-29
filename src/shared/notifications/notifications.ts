import type { Notice, ScheduledNotice } from './notice';

// Only on phones. See `notifications.native.ts`.

export const askToNotify = async () => false;
export const canNotify = async () => false;
export async function replaceScheduled(_notices: ScheduledNotice[]) {}
export async function showNow(_notice: Notice) {}
export async function showUpdate(_notice: Notice) {}
export async function hideUpdate() {}
export const takeOpenedPath = (): string | null => null;
export const onNoticeOpened = (_open: (path: string) => void) => () => {};
