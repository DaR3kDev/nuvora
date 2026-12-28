import { useState } from 'react';

import { NewCodeForm, RecoveryCode } from '~/features/recovery-code';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, Loaded } from '~/shared/ui';

export function RecoveryCodePage({ navigation }: ScreenProps<'RecoveryCode'>) {
  const [code, setCode] = useState<string | null>(null);
  return (
    <FormScreen>
      {code ? (
        <Loaded>
          <RecoveryCode code={code} onDone={navigation.goBack} />
        </Loaded>
      ) : (
        <NewCodeForm onCreated={setCode} />
      )}
    </FormScreen>
  );
}
