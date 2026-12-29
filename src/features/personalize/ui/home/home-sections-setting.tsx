import IconArrowUp from '@tabler/icons-react-native/IconArrowUp';
import { StyleSheet, View } from 'react-native';

import {
  type HomeSection,
  raiseHomeSection,
  toggleHomeSection,
  usePreferences,
} from '~/shared/preferences';
import { Glide, IconButton, SwitchRow, Text } from '~/shared/ui';

export const homeSectionLabels: Record<HomeSection, string> = {
  streak: 'Racha de días',
  shortcuts: 'Accesos directos',
  salary: 'Reparto del salario',
  budgets: 'Presupuestos',
  categories: 'En qué gastaste',
  recent: 'Últimos movimientos',
};

/** Which parts the first screen has, in the order they appear there. */
export function HomeSectionsSetting() {
  const hidden = usePreferences((preferences) => preferences.hiddenSections);
  const order = usePreferences((preferences) => preferences.sectionOrder);
  return (
    <View className="gap-1">
      {order.map((section, index) => (
        <Glide key={section} style={styles.row}>
          <View className="flex-1">
            <SwitchRow
              label={homeSectionLabels[section]}
              value={!hidden.includes(section)}
              onChange={() => toggleHomeSection(section)}
            />
          </View>
          <View className="-mr-3 size-12">
            {index > 0 && (
              <IconButton
                label={`Subir ${homeSectionLabels[section]}`}
                icon={IconArrowUp}
                size={20}
                color="textSecondary"
                onPress={() => raiseHomeSection(section)}
              />
            )}
          </View>
        </Glide>
      ))}
      <Text variant="small" color="textSecondary">
        La flecha sube una sección
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 4 } });
