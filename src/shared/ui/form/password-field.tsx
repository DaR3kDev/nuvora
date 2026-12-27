import IconEye from '@tabler/icons-react-native/IconEye';
import IconEyeOff from '@tabler/icons-react-native/IconEyeOff';
import { type ComponentProps, useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { Pressable } from 'react-native';

import { Icon } from '../icon';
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onPress={() => setVisible(!visible)}
          className="size-12 items-center justify-center rounded-xl active:opacity-50"
        >
          <Icon icon={visible ? IconEyeOff : IconEye} size={22} color="textSecondary" />
        </Pressable>
      }
    />
  );
}
