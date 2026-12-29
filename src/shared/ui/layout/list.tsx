import { Children, isValidElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { Arrive, Glide } from '../motion';
import { Text } from '../text/text';

/** The surface that holds what belongs together. */
export function Card({ children }: { children: ReactNode }) {
  return <View className="rounded-2xl bg-popover p-4">{children}</View>;
}

type ListProps = {
  /** Right on the screen, without a surface. For movements, which are many and read as a page. */
  flat?: boolean;
  /** The rows are there from the start. For a long list, which takes them out and back in. */
  still?: boolean;
  children: ReactNode;
};

/**
 * Keeps rows together. There are no lines: their height is what sets them apart. They come in one
 * after another, and a new one makes room for itself.
 */
export function List({ flat, still, children }: ListProps) {
  const rows = Children.toArray(children).map((child, index) => {
    const key = isValidElement(child) ? child.key : index;
    return still ? (
      <Glide key={key}>{child}</Glide>
    ) : (
      <Arrive key={key} index={index}>
        {child}
      </Arrive>
    );
  });
  return (
    <View className={flat ? '-mx-4' : 'overflow-hidden rounded-2xl bg-popover py-1'}>
      {still ? <LayoutAnimationConfig skipEntering>{rows}</LayoutAnimationConfig> : rows}
    </View>
  );
}

/** The place of the icon of a row, as wide in all of them. */
export function RowIcon({ children }: { children: ReactNode }) {
  return <View className="w-6 items-center">{children}</View>;
}

type RowProps = {
  title: string;
  detail?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Shown below the title, across the whole row. */
  footer?: ReactNode;
  /** Without it, the row only shows something. */
  onPress?: () => void;
};

export function ListRow({ title, detail, leading, trailing, footer, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress && 'button'}
      disabled={!onPress}
      onPress={onPress}
      className={`min-h-14 justify-center gap-2 rounded-xl px-4 active:bg-secondary ${onPress ? 'hover:bg-secondary' : ''} ${footer ? 'py-3' : 'py-2'}`}
    >
      <View className="flex-row items-center gap-3">
        {leading}
        <View className="flex-1">
          <Text numberOfLines={2}>{title}</Text>
          {detail ? (
            <Text variant="small" color="textSecondary" numberOfLines={2}>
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
