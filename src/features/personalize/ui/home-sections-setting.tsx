import { View } from 'react-native';

import {
  type HomeSection,
  homeSections,
  toggleHomeSection,
  usePreferences,
} from '~/shared/preferences';
import { SwitchRow } from '~/shared/ui';

const labels: Record<HomeSection, { label: string; detail: string }> = {
  salary: { label: 'Reparto del salario', detail: 'Cómo va cada parte este mes.' },
  categories: { label: 'En qué gastaste', detail: 'Tus gastos por categoría.' },
  recent: { label: 'Últimos movimientos', detail: 'Los cinco más recientes del mes.' },
};

export function HomeSectionsSetting() {
  const hidden = usePreferences((preferences) => preferences.hiddenSections);
  return (
    <View className="gap-4">
      {homeSections.map((section) => (
        <SwitchRow
          key={section}
          {...labels[section]}
          value={!hidden.includes(section)}
          onChange={() => toggleHomeSection(section)}
        />
      ))}
    </View>
  );
}
