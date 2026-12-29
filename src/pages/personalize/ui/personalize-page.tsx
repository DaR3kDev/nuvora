import { useState } from 'react';
import { View } from 'react-native';

import {
  AccentSetting,
  AmountsSetting,
  BlackSetting,
  CategoryOrderSetting,
  canChooseStart,
  HomeSectionsSetting,
  HomeTitleSetting,
  IconLineSetting,
  KeepAddingSetting,
  LogoSetting,
  ModeSetting,
  ResetButton,
  ShortcutsSetting,
  StartTabSetting,
  UsualAccountSetting,
} from '~/features/personalize';
import { usePreferences } from '~/shared/preferences';
import { Appear, Card, Choices, FormScreen, Glide, Section, Text } from '~/shared/ui';

import { PocketsPanel } from './pockets-panel';
import { Preview } from './preview';

const panels = [
  { value: 'look', label: 'Aspecto' },
  { value: 'home', label: 'Inicio' },
  { value: 'pockets', label: 'Cajitas' },
  { value: 'adding', label: 'Anotar' },
] as const;

/** In parts, so that what is chosen and what it changes fit on the screen together. */
export function PersonalizePage() {
  const [panel, setPanel] = useState<(typeof panels)[number]['value']>('look');
  return (
    <FormScreen>
      <Choices label="Qué cambiar" options={panels} value={panel} onChange={setPanel} segmented />
      {(panel === 'look' || panel === 'home') && <Preview />}
      <Appear key={panel} style={{ gap: 28 }}>
        {panel === 'look' && <LookPanel />}
        {panel === 'home' && <HomePanel />}
        {panel === 'pockets' && <PocketsPanel />}
        {panel === 'adding' && <AddingPanel />}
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

function LookPanel() {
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
      <Section title="Logo">
        <LogoSetting />
      </Section>
      <Section title="Iconos">
        <IconLineSetting />
      </Section>
    </>
  );
}

function HomePanel() {
  const withShortcuts = usePreferences(
    ({ hiddenSections }) => !hiddenSections.includes('shortcuts'),
  );
  return (
    <>
      <HomeTitleSetting />
      <Section title="Qué muestra">
        <Card>
          <HomeSectionsSetting />
        </Card>
      </Section>
      {withShortcuts && (
        <Glide>
          <Section title="Accesos directos">
            <ShortcutsSetting />
          </Section>
        </Glide>
      )}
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

/** How a new movement starts and ends. */
function AddingPanel() {
  return (
    <>
      <Section title="Cuenta al empezar">
        <UsualAccountSetting />
      </Section>
      <Section title="Orden de las categorías">
        <CategoryOrderSetting />
      </Section>
      <Section title="Al guardar">
        <Card>
          <KeepAddingSetting />
        </Card>
      </Section>
    </>
  );
}
