import { View } from 'react-native';

import { countOf } from '~/shared/lib';
import { Button, Text } from '~/shared/ui';

type Props = {
  added: number;
  /** They were already there. */
  repeated: number;
  pending: boolean;
  onUndo: () => void;
  onDone: () => void;
};

export function ImportDone({ added, repeated, pending, onUndo, onDone }: Props) {
  return (
    <>
      <View className="gap-1">
        <Text variant="heading">
          {added === 0
            ? 'No había nada nuevo'
            : countOf(added, 'movimiento importado', 'movimientos importados')}
        </Text>
        {repeated > 0 && (
          <Text color="textSecondary">
            {countOf(repeated, 'ya estaba y no se repitió', 'ya estaban y no se repitieron')}
          </Text>
        )}
      </View>
      <Button label="Listo" disabled={pending} onPress={onDone} />
      {added > 0 && (
        <Button
          label={pending ? 'Un momento…' : 'Deshacer importación'}
          variant="secondary"
          disabled={pending}
          onPress={onUndo}
        />
      )}
    </>
  );
}
