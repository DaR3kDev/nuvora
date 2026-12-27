import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function Overlay({ children }: { children: ReactNode }) {
  return <View style={StyleSheet.absoluteFill}>{children}</View>;
}
