import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Radius, Spacing, useTheme } from '../theme';
import { Text } from './text';

/** Groups rows on one surface with a divider between them. */
export function List({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.list, { backgroundColor: theme.surface }]}>
      {Children.toArray(children).map((child, index) => (
        <View key={isValidElement(child) ? child.key : String(child)}>
          {index > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
          {child}
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Shown below the title, across the whole row. */
  footer?: ReactNode;
  onPress: () => void;
};

export function ListRow({ title, detail, leading, trailing, footer, onPress }: RowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.raised }]}
    >
      <View style={styles.line}>
        {leading}
        <View style={styles.text}>
          <Text numberOfLines={1}>{title}</Text>
          {detail ? (
            <Text variant="small" color="textSecondary" numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
        {trailing}
      </View>
      {footer}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { borderRadius: Radius.card, overflow: 'hidden' },
  divider: { height: 1, marginHorizontal: 20 },
  row: {
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 12,
    justifyContent: 'center',
    gap: Spacing.two,
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1 },
});
