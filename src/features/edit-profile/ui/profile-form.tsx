import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import {
  Avatar,
  avatarOptions,
  avatarSymbols,
  profileSchema,
  toImage,
  toSymbol,
  updateProfile,
} from '~/entities/session';
import { Appear, Choices, Field, FormActions, FormTextField, Icon, Text } from '~/shared/ui';

type Props = { user: { name: string; image?: string | null }; onDone: () => void };

/** Stands for `null`, which cannot be an option. */
const INITIAL = '';

const symbolOptions = avatarSymbols.map((value) => ({
  value,
  label: avatarOptions[value].label,
  icon: <Icon icon={avatarOptions[value].icon} size={22} />,
}));

export function ProfileForm({ user, onDone }: Props) {
  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, symbol: toSymbol(user.image) },
  });
  const { control } = form;
  const name = useWatch({ control, name: 'name' });
  const { field: symbol } = useController({ control, name: 'symbol' });
  const initial = ([...name.trim()][0] ?? 'A').toUpperCase();

  return (
    <>
      <View className="items-center">
        <Appear key={symbol.value}>
          <Avatar name={name} image={toImage(symbol.value)} size={96} />
        </Appear>
      </View>
      <Field label="Tu imagen">
        <Choices
          label="Tu imagen"
          iconsOnly
          options={[
            {
              value: INITIAL,
              label: 'Inicial del nombre',
              icon: <Text variant="strong">{initial}</Text>,
            },
            ...symbolOptions,
          ]}
          value={symbol.value ?? INITIAL}
          onChange={(value) => symbol.onChange(value === INITIAL ? null : value)}
        />
      </Field>
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        autoComplete="name"
        maxLength={60}
      />
      <FormActions
        form={form}
        onSave={updateProfile}
        savedMessage="Perfil actualizado"
        onDone={onDone}
      />
    </>
  );
}
