import { create } from 'zustand';

import { readWidgetSettings, writeWidgetSettings } from '../api/storage';
import type { WidgetSettings, WidgetTopic } from './settings';

const useStore = create<{ settings: WidgetSettings | null }>(() => ({
  settings: readWidgetSettings(),
}));

/** Nothing is shown until the user asks for it. */
const nothingShown = (userId: string): WidgetSettings => ({
  userId,
  shown: [],
  favoritePocketIds: [],
});

const settingsOf = (userId: string, settings: WidgetSettings | null) =>
  settings?.userId === userId ? settings : nothingShown(userId);

export function useWidgetSettings(userId: string): WidgetSettings {
  return settingsOf(userId, useStore().settings);
}

const toggled = <T>(list: T[], item: T) =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

function update(userId: string, change: (current: WidgetSettings) => Partial<WidgetSettings>) {
  const current = settingsOf(userId, useStore.getState().settings);
  const settings = { ...current, ...change(current) };
  writeWidgetSettings(settings);
  useStore.setState({ settings });
}

export const toggleTopic = (userId: string, topic: WidgetTopic) =>
  update(userId, ({ shown }) => ({ shown: toggled(shown, topic) }));

export const toggleFavoritePocket = (userId: string, pocketId: string) =>
  update(userId, ({ favoritePocketIds }) => ({
    favoritePocketIds: toggled(favoritePocketIds, pocketId),
  }));
