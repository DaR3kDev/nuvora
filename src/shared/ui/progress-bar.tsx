import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme';

/** `percent` goes from 0 to 100. */
export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      style={[styles.track, { backgroundColor: theme.raised }]}
    >
      <View style={[styles.bar, { width: `${percent}%`, backgroundColor: theme.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
});
