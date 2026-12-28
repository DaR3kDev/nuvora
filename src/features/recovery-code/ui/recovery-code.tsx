import { Platform, Share } from 'react-native';

import { Button, Card, Text, toast } from '~/shared/ui';

const onWeb = Platform.OS === 'web';

async function keep(code: string) {
  try {
    if (!onWeb) {
      await Share.share({ message: `Mi código de recuperación de Nuvora: ${code}` });
      return;
    }
    await navigator.clipboard.writeText(code);
    toast.success('Código copiado');
  } catch {
    toast.error('No se pudo. Anótalo a mano.');
  }
}

type Props = { code: string; onDone: () => void };

/** Shown once: afterwards nobody can read it again, only create another. */
export function RecoveryCode({ code, onDone }: Props) {
  return (
    <>
      <Text color="textSecondary">
        Si olvidas tu contraseña, con este código eliges otra. Guárdalo fuera de este teléfono: no
        lo volveremos a mostrar.
      </Text>
      <Card>
        <Text variant="heading" selectable className="text-center">
          {code}
        </Text>
      </Card>
      <Button
        label={onWeb ? 'Copiar código' : 'Guardar o compartir'}
        variant="secondary"
        onPress={() => keep(code)}
      />
      <Button label="Ya lo guardé" onPress={onDone} />
    </>
  );
}
