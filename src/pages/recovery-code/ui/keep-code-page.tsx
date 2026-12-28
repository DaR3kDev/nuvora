import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { forgetCode, useRecoveryStore } from '~/entities/session';
import { RecoveryCode } from '~/features/recovery-code';
import { Spacing } from '~/shared/theme';
import { FormScreen, Loaded, LoadStatus, Text } from '~/shared/ui';

/** Before the app opens, for who has just registered or recovered their access. */
export function KeepCodePage() {
  const insets = useSafeAreaInsets();
  const code = useRecoveryStore((state) => state.code);
  return (
    <FormScreen>
      <View style={{ paddingTop: insets.top + Spacing.five }}>
        <Text variant="title" accessibilityRole="header">
          Guarda tu código
        </Text>
      </View>
      {code ? (
        <Loaded>
          <RecoveryCode code={code} onDone={forgetCode} />
        </Loaded>
      ) : (
        <LoadStatus shape="form" onRetry={forgetCode} />
      )}
    </FormScreen>
  );
}
