import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { type Face, faces } from './faces';
import type { Notice, ScheduledNotice } from './notice';

// Made by the phone itself: nothing goes through a server, and they arrive without internet.

/** Their names are what the settings of the phone show, where each one can be turned off. */
const channels = {
  reminders: 'Recordatorios',
  updates: 'Versiones nuevas',
};
type Channel = keyof typeof channels;

const UPDATE = 'nuvora.update';

// Without it, the ones that arrive while the app is open are never seen.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Android needs one before asking for permission. */
async function prepareChannel(channel: Channel) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(channel, {
    name: channels[channel],
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
}

export const canNotify = async () => (await Notifications.getPermissionsAsync()).granted;

/** Whether the phone lets the app announce things, asking the person the first time. */
export async function askToNotify() {
  await prepareChannel('reminders');
  if (await canNotify()) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Where the notice will find its drawing weeks later. Android may empty the cache before. */
async function drawingOf(face: Face) {
  try {
    const folder = new Directory(Paths.document, 'rabbit');
    const file = new File(folder, `${face}.png`);
    if (!file.exists) {
      folder.create({ intermediates: true, idempotent: true });
      const { localUri } = await Asset.fromModule(faces[face]).downloadAsync();
      if (!localUri) return undefined;
      await new File(localUri).copy(file);
    }
    return file.uri;
  } catch {
    // The words are what matters.
    return undefined;
  }
}

const contentOf = async ({ title, body, face, path }: Notice) => ({
  title,
  body,
  image: await drawingOf(face),
  data: { path },
});

/** Leaves these waiting, in place of all the ones there were. */
export async function replaceScheduled(notices: ScheduledNotice[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (notices.length === 0) return;
  await prepareChannel('reminders');
  for (const { date, ...notice } of notices) {
    await Notifications.scheduleNotificationAsync({
      content: await contentOf(notice),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: 'reminders',
      },
    });
  }
}

/** Only one at a time: a second one takes the place of the first. */
export async function showUpdate(notice: Notice) {
  await prepareChannel('updates');
  await Notifications.scheduleNotificationAsync({
    identifier: UPDATE,
    content: await contentOf(notice),
    trigger: Platform.OS === 'android' ? { channelId: 'updates' } : null,
  });
}

/** One right now, to see that they arrive. */
export async function showNow(notice: Notice) {
  await prepareChannel('reminders');
  await Notifications.scheduleNotificationAsync({
    content: await contentOf(notice),
    trigger: Platform.OS === 'android' ? { channelId: 'reminders' } : null,
  });
}

export const hideUpdate = () => Notifications.dismissNotificationAsync(UPDATE);

const pathOf = ({ notification }: Notifications.NotificationResponse) => {
  const path = notification.request.content.data?.path;
  return typeof path === 'string' ? path : null;
};

/** What the notice that opened the app was about. Only once: opening it again starts as usual. */
export function takeOpenedPath() {
  const response = Notifications.getLastNotificationResponse();
  if (!response) return null;
  Notifications.clearLastNotificationResponse();
  return pathOf(response);
}

/** For the ones touched while the app is open. */
export function onNoticeOpened(open: (path: string) => void) {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const path = pathOf(response);
    Notifications.clearLastNotificationResponse();
    if (path !== null) open(path);
  });
  return () => subscription.remove();
}
