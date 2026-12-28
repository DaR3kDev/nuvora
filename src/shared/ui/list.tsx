import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from './text';

/** The surface that holds what belongs together. */
export function Card({ children }: { children: ReactNode }) {
  return <View className="rounded-2xl bg-popover p-4">{children}</View>;
}

/** Keeps rows together on one surface. There are no lines: their height is what sets them apart. */
export function List({ children }: { children: ReactNode }) {
  return <View className="overflow-hidden rounded-2xl bg-popover py-1">{children}</View>;
}

/** The place of the icon of a row, as wide in all of them. */
export function RowIcon({ children }: { children: ReactNode }) {
  return (
    <View className="size-10 items-center justify-center rounded-xl bg-secondary">{children}</View>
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
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-14 justify-center gap-2 px-4 active:bg-secondary ${footer ? 'py-3' : 'py-2'}`}
    >
      <View className="flex-row items-center gap-3">
        {leading}
        <View className="flex-1">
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
