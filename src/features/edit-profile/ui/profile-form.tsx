import { zodResolver } from '@hookform/resolvers/zod';
import { useController, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import {
  Avatar,
  AvatarDrawing,
  avatarGroups,
  avatarOptions,
  MAX_USERNAME,
  namedProfileSchema,
  profileSchema,
  toImage,
  toSymbol,
  updateProfile,
} from '~/entities/session';
import { Appear, Choices, Field, FormActions, FormTextField } from '~/shared/ui';

type Props = {
  user: { name: string; username?: string | null; image?: string | null };
  onDone: () => void;
};

/** Stands for `null`, which cannot be an option. */
const INITIAL = '';

/** Five fit in a line of a phone, big enough to tell them apart. */
const DRAWING = 48;

const groups = [
  { title: 'Animales', symbols: avatarGroups.animals },
  { title: 'Paisajes', symbols: avatarGroups.places },
  { title: 'Objetos', symbols: avatarGroups.things },
].map(({ title, symbols }) => ({
  title,
  options: symbols.map((value) => ({
    value,
    label: avatarOptions[value].label,
    icon: <AvatarDrawing symbol={value} size={DRAWING} />,
  })),
}));

export function ProfileForm({ user, onDone }: Props) {
  const form = useForm({
    resolver: zodResolver(user.username ? namedProfileSchema : profileSchema),
    defaultValues: { name: user.name, username: user.username ?? '', symbol: toSymbol(user.image) },
  });
  const { control } = form;
  const name = useWatch({ control, name: 'name' });
  const { field: symbol } = useController({ control, name: 'symbol' });

  return (
    <>
      <View className="items-center">
        <Appear key={symbol.value}>
          <Avatar name={name} image={toImage(symbol.value)} size={96} />
        </Appear>
      </View>
      {groups.map(({ title, options }, index) => (
        <Field key={title} label={title}>
          <Choices
            label={title}
            iconsOnly
            options={
              index === 0
                ? [
                    {
                      value: INITIAL,
                      label: 'Inicial del nombre',
                      icon: <Avatar name={name || 'A'} size={DRAWING} />,
                    },
                    ...options,
                  ]
                : options
            }
            value={symbol.value ?? INITIAL}
            onChange={(value) => symbol.onChange(value === INITIAL ? null : value)}
          />
        </Field>
      ))}
      <FormTextField
        control={control}
        name="name"
        label="Nombre"
        autoComplete="name"
        maxLength={60}
      />
      <FormTextField
        control={control}
        name="username"
        label={user.username ? 'Usuario' : 'Usuario (opcional)'}
        hint={user.username ? 'Con él entras a Nuvora' : 'Para entrar sin escribir el correo'}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        maxLength={MAX_USERNAME}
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
