import { useEffect } from 'react';
import { View } from 'react-native';

import {
  canUpdate,
  checkForUpdate,
  installedVersion,
  type Release,
  useAppUpdate,
} from '~/entities/app-update';
import { InstallUpdate } from '~/features/update-app';
import { Button, EmptyState, FormError, FormScreen, Section, Text } from '~/shared/ui';

export function UpdatePage() {
  const { release } = useAppUpdate();
  useEffect(() => {
    checkForUpdate({ now: true });
  }, []);
  return (
    <FormScreen>
      {!canUpdate ? (
        <EmptyState
          title="Aquí siempre tienes la última versión"
          detail="Solo hay que actualizar la app instalada en un teléfono Android."
        />
      ) : release ? (
        <NewVersion release={release} />
      ) : (
        <UpToDate />
      )}
    </FormScreen>
  );
}

function NewVersion({ release }: { release: Release }) {
  return (
    <>
      <View>
        <Text variant="heading" accessibilityRole="header">
          Nuvora {release.version}
        </Text>
        <Text color="textSecondary">Tienes la {installedVersion}</Text>
      </View>
      <InstallUpdate release={release} />
      <Text variant="small" color="textSecondary">
        La primera vez, Android te pide permitir que Nuvora instale apps. Actívalo, vuelve y toca
        Actualizar otra vez: no se descarga de nuevo.
      </Text>
      {release.notes.length > 0 && (
        <Section title="Qué trae">
          <View className="gap-3">
            {release.notes.map((note) => (
              <Text key={note}>{note}</Text>
            ))}
          </View>
        </Section>
      )}
    </>
  );
}

function UpToDate() {
  const { checking, checkedAt, error } = useAppUpdate();
  const title = checking ? 'Buscando una versión nueva…' : 'Tienes la última versión';
  return (
    <>
      {(checking || checkedAt !== null) && !error && (
        <EmptyState title={title} detail={`Nuvora ${installedVersion}`} />
      )}
      {error && <FormError message={error} />}
      <Button
        label={checking ? 'Un momento…' : 'Buscar de nuevo'}
        variant="secondary"
        disabled={checking}
        onPress={() => checkForUpdate({ now: true })}
      />
    </>
  );
}
