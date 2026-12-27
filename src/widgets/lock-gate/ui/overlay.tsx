import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

// It covers the app at once and only fades when it is unlocked.

export function Overlay({ children }: { children: ReactNode }) {
  return (
    <Animated.View exiting={FadeOut.duration(200)} style={StyleSheet.absoluteFill}>
      {children}
    </Animated.View>
  );
}
