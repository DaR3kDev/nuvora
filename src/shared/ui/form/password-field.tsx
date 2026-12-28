import IconEye from '@tabler/icons-react-native/IconEye';
import IconEyeOff from '@tabler/icons-react-native/IconEyeOff';
import { type ComponentProps, useState } from 'react';
import type { FieldValues } from 'react-hook-form';

import { IconButton } from '../actions/icon-button';
import { FormTextField } from './controlled';

type Props<T extends FieldValues> = Omit<
  ComponentProps<typeof FormTextField<T>>,
  'secureTextEntry' | 'trailing'
>;

/** A password, hidden until the eye next to it is pressed. */
export function FormPasswordField<T extends FieldValues>(props: Props<T>) {
  const [visible, setVisible] = useState(false);
  return (
    <FormTextField
      autoCapitalize="none"
      // Once visible, the keyboard would correct it or learn it like any other word.
      autoCorrect={false}
      spellCheck={false}
      {...props}
      secureTextEntry={!visible}
      trailing={
        <IconButton
          label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          icon={visible ? IconEyeOff : IconEye}
          color="textSecondary"
          onPress={() => setVisible(!visible)}
        />
      }
    />
  );
}
