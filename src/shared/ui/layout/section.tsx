import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '../text/text';

type Props = {
  title: string;
  /** A link next to the title, to see more of the same. */
  action?: { label: string; onPress: () => void };
  children: ReactNode;
};

/** A titled part of a screen. Space separates it from the rest, not a box. */
export function Section({ title, action, children }: Props) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="heading" accessibilityRole="header" className="flex-1">
          {title}
        </Text>
        {action && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${action.label}, ${title}`}
            onPress={action.onPress}
            className="-my-3 -mr-3 min-h-12 justify-center rounded-xl px-3 hover:bg-secondary active:bg-secondary"
          >
            <Text color="textSecondary">{action.label}</Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}
