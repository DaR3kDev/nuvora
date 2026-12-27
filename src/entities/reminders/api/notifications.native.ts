import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from '../model/reminder';

// Made by the phone itself: nothing goes through a server, and they arrive without internet.

const CHANNEL = 'reminders';

/** Android needs one before asking for permission. Its name is what the phone's settings show. */
async function prepareChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Recordatorios',
    importance: Notifications.AndroidImportance.DEFAULT,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  });
}

/** Whether the phone lets the app announce things, asking the user the first time. */
export async function askToNotify() {
  await prepareChannel();
  if ((await Notifications.getPermissionsAsync()).granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function replaceAll(reminders: Reminder[]) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (reminders.length === 0) return;
  await prepareChannel();
  for (const { title, body, date, hour } of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: date
        ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour,
            minute: 0,
            channelId: CHANNEL,
          },
    });
  }
}

let last: Promise<void> = Promise.resolve();

/** Replaces the ones that were waiting. In order, so two changes in a row do not mix. */
export function scheduleReminders(reminders: Reminder[]) {
  last = last
    .then(() => replaceAll(reminders))
    // Without them the app works the same. The next change tries again.
    .catch(() => {});
  return last;
}
