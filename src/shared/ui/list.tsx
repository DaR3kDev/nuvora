import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from './text';

/** Keeps rows together. They have no box or lines: their height is what sets them apart. */
export function List({ children }: { children: ReactNode }) {
  return <View className="-my-2">{children}</View>;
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
      className={`-mx-3 min-h-14 justify-center gap-2 rounded-xl px-3 active:bg-secondary ${footer ? 'py-3' : 'py-2'}`}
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
