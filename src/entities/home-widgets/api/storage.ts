import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { type WidgetSettings, widgetSettingsSchema } from '../model/settings';

const KEY = 'nuvora.widgets';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Only on Android, and only in Nuvora's own build: Expo Go does not include the widgets. */
export const hasHomeWidgets =
  Platform.OS === 'android' && requireOptionalNativeModule('ExpoWidgets') !== null;

export function readWidgetSettings(): WidgetSettings | null {
  if (!hasHomeWidgets) return null;
  try {
    const saved = SecureStore.getItem(KEY, options);
    return saved === null ? null : widgetSettingsSchema.parse(JSON.parse(saved));
  } catch {
    return null;
  }
}

export function writeWidgetSettings(settings: WidgetSettings) {
  SecureStore.setItem(KEY, JSON.stringify(settings), options);
}
