import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressScale } from '../motion';

type Props = PressableProps & {
  /** Of the box that shrinks: its place on the screen. */
  boxStyle?: StyleProp<ViewStyle>;
  /** For one option among several, whether it is the chosen one. */
  checked?: boolean;
};

/** Something to touch that shrinks a little under the finger. A button, unless told otherwise. */
export function Press({ boxStyle, checked, ...props }: Props) {
  const { style, handlers } = usePressScale();
  const option = checked !== undefined && {
    accessibilityRole: 'radio' as const,
    accessibilityState: { checked },
    'aria-checked': checked,
  };
  return (
    <Animated.View style={[boxStyle, style]}>
      <Pressable accessibilityRole="button" {...option} {...props} {...handlers} />
    </Animated.View>
  );
}
