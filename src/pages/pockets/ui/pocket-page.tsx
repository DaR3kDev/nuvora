import { useState } from 'react';
import { View } from 'react-native';

import { type PocketMovementType, usePocket, usePocketMovements } from '~/entities/pocket';
import { PocketLookSetting } from '~/features/personalize';
import type { ScreenProps } from '~/shared/navigation';
import {
  Appear,
  Columns,
  Disclosure,
  FormScreen,
  Loaded,
  LoadStatus,
  Section,
  StaleNotice,
  useRecordHeader,
} from '~/shared/ui';
import { MovementHistory } from './movement-history';
import { PocketActions } from './pocket-actions';
import { PocketSummary } from './pocket-summary';
import { StatusActions } from './status-actions';

export function PocketPage({ route, navigation }: ScreenProps<'Pocket'>) {
  const { id } = route.params;
  const pocket = usePocket(id);
  const movements = usePocketMovements(id);
  const [styling, setStyling] = useState(false);
  const editable = pocket.data !== undefined && pocket.data.status !== 'archived';

  useRecordHeader(navigation, {
    title: pocket.data?.name,
    editLabel: 'Editar cajita',
    onEdit: editable ? () => navigation.navigate('PocketEditor', { id }) : undefined,
  });

  if (!pocket.data) {
    return (
      <FormScreen>
        <LoadStatus error={pocket.error?.message} onRetry={pocket.refetch} />
      </FormScreen>
    );
  }

  const { status, balance } = pocket.data;
  const move = (type: PocketMovementType) => navigation.navigate('PocketMove', { id, type });
  const receives = status === 'active' || status === 'paused';

  return (
    <FormScreen>
      <StaleNotice queries={[pocket, movements]} />
      <Loaded>
        <Columns
          main={
            <>
              <PocketSummary pocket={pocket.data} />
              <PocketActions receives={receives} hasMoney={balance > 0} onMove={move} />
            </>
          }
          aside={
            <Section title="Historial">
              {/* The pocket is already known. Only its history can be on its way. */}
              {movements.data ? (
                <Appear>
                  <MovementHistory pocketId={id} movements={movements.data} />
                </Appear>
              ) : (
                <LoadStatus
                  error={movements.error?.message}
                  onRetry={movements.refetch}
                  shape="rows"
                />
              )}
            </Section>
          }
          end={
            <View className="gap-3">
              {editable && (
                <Disclosure
                  title="Aspecto"
                  detail="Su color y su icono"
                  open={styling}
                  onToggle={() => setStyling(!styling)}
                >
                  <PocketLookSetting pocketId={id} />
                </Disclosure>
              )}
              <StatusActions
                pocket={pocket.data}
                hasHistory={movements.data?.length !== 0}
                onDeleted={navigation.goBack}
              />
            </View>
          }
        />
      </Loaded>
    </FormScreen>
  );
}
