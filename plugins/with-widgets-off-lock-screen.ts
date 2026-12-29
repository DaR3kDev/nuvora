import path from 'node:path';
import { type ConfigPlugin, withDangerousMod } from 'expo/config-plugins';

// With its extension: Expo runs the plugins one by one, without the resolver of the app.
import { changeInfo, widgetFiles } from './widget-files.ts';

const CATEGORY = 'android:widgetCategory="home_screen"';

/**
 * Android 16 can offer home screen widgets on the lock screen too. `not_keyguard` opts out of it,
 * and older versions ignore it. `expo-widgets` has no option for this, so the files it generates
 * are changed here. Must be listed before `expo-widgets`: the last plugin writes its files first.
 */
const withWidgetsOffLockScreen: ConfigPlugin = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res');
      for (const { name, file } of widgetFiles(config)) {
        changeInfo(res, file, (xml) => {
          // Balances must not reach the lock screen because of a silent change in expo-widgets.
          if (!xml.includes(CATEGORY)) throw new Error(`${name} could reach the lock screen.`);
          return xml.replace(CATEGORY, 'android:widgetCategory="home_screen|not_keyguard"');
        });
      }
      return config;
    },
  ]);

export default withWidgetsOffLockScreen;
