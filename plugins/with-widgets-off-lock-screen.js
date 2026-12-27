const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const CATEGORY = 'android:widgetCategory="home_screen"';

/**
 * Android 16 can offer home screen widgets on the lock screen too. `not_keyguard` opts out of it,
 * and older versions ignore it. `expo-widgets` has no option for this, so the files it generates
 * are changed here. Must be listed before `expo-widgets`: the last plugin writes its files first.
 */
module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (config) => {
      const folder = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      const files = fs.existsSync(folder) ? fs.readdirSync(folder) : [];
      let changed = 0;
      for (const file of files) {
        const filePath = path.join(folder, file);
        const xml = fs.readFileSync(filePath, 'utf8');
        if (!xml.includes(CATEGORY)) continue;
        fs.writeFileSync(
          filePath,
          xml.replace(CATEGORY, 'android:widgetCategory="home_screen|not_keyguard"'),
        );
        changed += 1;
      }
      // Balances must not reach the lock screen because of a silent change in expo-widgets.
      if (changed === 0) throw new Error('No widget was found to keep off the lock screen.');
      return config;
    },
  ]);
