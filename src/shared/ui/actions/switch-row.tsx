import { Platform, StyleSheet, Switch, View } from 'react-native';

import { Spacing, useTheme } from '../../theme';
import { Text } from '../text/text';

/** The same in both themes: the dark surface would hide it. */
const THUMB = '#FFFFFF';

type Props = {
  label: string;
  detail?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

/** Something that is on or off, and changes at once. */
export function SwitchRow({ label, detail, value, onChange, disabled }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text>{label}</Text>
        {detail && (
          <Text variant="small" color="textSecondary">
            {detail}
          </Text>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: theme.accent, false: theme.border }}
        thumbColor={THUMB}
        {...(Platform.OS === 'web' && { activeThumbColor: THUMB })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  text: { flex: 1 },
});
