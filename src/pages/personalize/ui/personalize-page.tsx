import { useState } from 'react';
import { View } from 'react-native';

import {
  AccentSetting,
  AmountsSetting,
  BlackSetting,
  canChooseStart,
  HomeSectionsSetting,
  HomeTitleSetting,
  ModeSetting,
  ResetButton,
  StartTabSetting,
} from '~/features/personalize';
import { usePreferences } from '~/shared/preferences';
import { Appear, Card, Choices, FormScreen, Glide, Section, Text } from '~/shared/ui';

import { PocketsPanel } from './pockets-panel';
import { Preview } from './preview';

const panels = [
  { value: 'colors', label: 'Colores' },
  { value: 'home', label: 'Inicio' },
  { value: 'pockets', label: 'Cajitas' },
] as const;

/** In parts, so that what is chosen and what it changes fit on the screen together. */
export function PersonalizePage() {
  const [panel, setPanel] = useState<(typeof panels)[number]['value']>('colors');
  return (
    <FormScreen>
      <Choices label="Qué cambiar" options={panels} value={panel} onChange={setPanel} segmented />
      {panel !== 'pockets' && <Preview />}
      <Appear key={panel} style={{ gap: 28 }}>
        {panel === 'colors' && <ColorsPanel />}
        {panel === 'home' && <HomePanel />}
        {panel === 'pockets' && <PocketsPanel />}
      </Appear>
      <View className="gap-3">
        <ResetButton />
        <Text variant="small" color="textSecondary" className="text-center">
          Se guarda al momento, solo en este dispositivo
        </Text>
      </View>
    </FormScreen>
  );
}

function ColorsPanel() {
  const mode = usePreferences((preferences) => preferences.mode);
  return (
    <>
      <Section title="Color">
        <Card>
          <AccentSetting />
        </Card>
      </Section>
      <Section title="Tema">
        <ModeSetting />
        {mode !== 'light' && (
          <Glide>
            <Card>
              <BlackSetting />
            </Card>
          </Glide>
        )}
      </Section>
    </>
  );
}

function HomePanel() {
  return (
    <>
      <HomeTitleSetting />
      <Section title="Qué muestra">
        <Card>
          <HomeSectionsSetting />
        </Card>
      </Section>
      {canChooseStart && (
        <Section title="Al abrir Nuvora">
          <StartTabSetting />
        </Section>
      )}
      <Section title="Privacidad">
        <Card>
          <AmountsSetting />
        </Card>
      </Section>
    </>
  );
}
