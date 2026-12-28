import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { savedValue } from '~/shared/secure-storage';

import { type WidgetSettings, widgetSettingsSchema } from '../model/settings';

const saved = savedValue('nuvora.widgets', widgetSettingsSchema);

/** Only on Android, and only in Nuvora's own build: Expo Go does not include the widgets. */
export const hasHomeWidgets =
  Platform.OS === 'android' && requireOptionalNativeModule('ExpoWidgets') !== null;

export function readWidgetSettings(): WidgetSettings | null {
  if (!hasHomeWidgets) return null;
  try {
    return saved.read();
  } catch {
    return null;
  }
}

export const writeWidgetSettings = saved.write;
