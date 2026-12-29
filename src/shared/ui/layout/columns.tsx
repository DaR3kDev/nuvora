import { Children, isValidElement, type ReactNode, useContext } from 'react';
import { StyleSheet, View } from 'react-native';

import { MaxContentWidth } from '../../theme';
import { Gap } from './gap';
import { useScreenSize } from './screen-size';

type ColumnsProps = {
  main: ReactNode;
  /** Next to `main` when there is room, and after it when there is not. */
  aside?: ReactNode;
  /** The last thing on a narrow screen. On a wide one, it stays under `main`. */
  end?: ReactNode;
};

/** The parts of a screen, in one or two columns. */
export function Columns({ main, aside, end }: ColumnsProps) {
  const gap = useContext(Gap);
  const { columns } = useScreenSize();
  if (!columns || !aside) {
    return (
      <View style={[{ gap }, columns && styles.alone]}>
        {main}
        {aside}
        {end}
      </View>
    );
  }
  return (
    <View style={styles.row}>
      <View style={[styles.column, { gap }]}>
        {main}
        {end}
      </View>
      <View style={[styles.column, { gap }]}>{aside}</View>
    </View>
  );
}

/** Cards one under the other, or in pairs when there is room. */
export function CardGrid({ children }: { children: ReactNode }) {
  const { pairs } = useScreenSize();
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((child, index) => (
        <View
          key={isValidElement(child) ? child.key : index}
          style={[styles.cell, pairs && styles.half]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  alone: { maxWidth: MaxContentWidth },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 40 },
  column: { flex: 1, minWidth: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, rowGap: 12 },
  cell: { width: '100%', paddingHorizontal: 6 },
  half: { width: '50%' },
});
