import { ScrollView, View } from 'react-native';

import { MaxContentWidth } from '~/shared/theme';
import { Enter, Text } from '~/shared/ui';

import type { Part } from './parts';

type Props = {
  part: Part;
  width: number;
  /** It is the one on screen. */
  active: boolean;
  /** Its example has already been filled. */
  shown: boolean;
};

export function Section({
  part: { title, detail, Picture, Example },
  width,
  active,
  shown,
}: Props) {
  return (
    <ScrollView
      style={{ width }}
      contentContainerStyle={{ flexGrow: 1 }}
      // A screen reader only finds the section on screen.
      aria-hidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      <View
        className="w-full flex-1 gap-6 self-center px-2 pt-2 pb-4"
        style={{ maxWidth: MaxContentWidth }}
      >
        <View className="flex-1 justify-end px-5 pt-20" style={{ minHeight: 290 }}>
          {/* The example comes out of the drawing, to leave it in sight. */}
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            className="absolute inset-x-0 top-0 overflow-hidden rounded-[32px]"
            style={{ bottom: 56 }}
          >
            <Picture active={active} />
          </View>
          <Example shown={shown} />
        </View>
        <Enter active={active} y={14} delay={120} duration={600} className="gap-2 px-4">
          <Text variant="title" accessibilityRole="header" className="text-center">
            {title}
          </Text>
          <Text variant="lead" className="text-center">
            {detail}
          </Text>
        </Enter>
      </View>
    </ScrollView>
  );
}
