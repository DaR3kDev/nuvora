import { View } from 'react-native';

import { pocketIcons } from '~/entities/pocket';
import { setPocketLook, usePocketLook } from '~/shared/preferences';
import { Button, Card, Choices, Glide, Icon } from '~/shared/ui';

import { ColorChoices } from './color-choices';

const iconOptions = Object.entries(pocketIcons).map(([value, { label, icon }]) => ({
  value,
  label,
  icon: <Icon icon={icon} size={22} />,
}));

/** The color and the icon that tell a pocket apart. They change at once. */
export function PocketLookSetting({ pocketId }: { pocketId: string }) {
  const { color, icon } = usePocketLook(pocketId);
  return (
    <View className="gap-3">
      <Card>
        <ColorChoices value={color} onChange={(next) => setPocketLook(pocketId, { color: next })} />
      </Card>
      <Choices
        label="Icono"
        options={iconOptions}
        value={icon ?? null}
        onChange={(next) => setPocketLook(pocketId, { icon: next })}
        iconsOnly
      />
      {(color || icon) && (
        <Glide>
          <Button
            label="Volver al aspecto automático"
            variant="secondary"
            onPress={() => setPocketLook(pocketId, { color: undefined, icon: undefined })}
          />
        </Glide>
      )}
    </View>
  );
}
