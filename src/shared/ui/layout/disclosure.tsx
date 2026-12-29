import IconChevronDown from '@tabler/icons-react-native/IconChevronDown';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '../art/icon';
import { Glide, HalfTurn, Unfold } from '../motion';
import { Text } from '../text/text';

type Props = {
  title: string;
  /** What is inside, to decide whether to open it. */
  detail: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** Keeps aside what few people need, so the rest is easier to see. */
export function Disclosure({ title, detail, open, onToggle, children }: Props) {
  return (
    <Glide style={{ gap: 20 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={onToggle}
        className="min-h-14 flex-row items-center gap-3 rounded-2xl bg-popover px-4 py-3 hover:bg-secondary active:bg-secondary"
      >
        <View className="flex-1">
          <Text>{title}</Text>
          <Text variant="small" color="textSecondary">
            {detail}
          </Text>
        </View>
        <HalfTurn active={open}>
          <Icon icon={IconChevronDown} size={20} color="textSecondary" />
        </HalfTurn>
      </Pressable>
      {open && <Unfold style={{ gap: 20 }}>{children}</Unfold>}
    </Glide>
  );
}
