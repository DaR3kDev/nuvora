import * as ScreenCapture from 'expo-screen-capture';
import { useEffect } from 'react';
import { Platform } from 'react-native';

/**
 * Hides the app's content in the list of recent apps. Android can only do it by also blocking
 * screenshots.
 */
export function useScreenProtection(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    // A phone that refuses still has the lock itself.
    const ignore = () => {};
    if (Platform.OS === 'android') {
      ScreenCapture.preventScreenCaptureAsync('lock').catch(ignore);
      return () => {
        ScreenCapture.allowScreenCaptureAsync('lock').catch(ignore);
      };
    }
    ScreenCapture.enableAppSwitcherProtectionAsync(1).catch(ignore);
    return () => {
      ScreenCapture.disableAppSwitcherProtectionAsync().catch(ignore);
    };
  }, [enabled]);
}
