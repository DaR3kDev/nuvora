import { Box, Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
} from '@expo/ui/jetpack-compose/modifiers';

import type { WidgetLook } from '../model/look';

/** Two shortcuts to the form. They show no data, and the app still asks to unlock first. */
export const quickActionsLayout = ({
  accent = '#B99FFF',
  onAccent = '#1C0F45',
}: Partial<WidgetLook>) => {
  'widget';
  const action = (label: string, type: string, color: string, textColor: string) => (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxWidth(),
        height(48),
        background(color),
        cornerRadius(12),
        openURL(`nuvora://transaction/new?type=${type}`),
      ]}
    >
      <Text color={textColor} maxLines={1} style={{ fontSize: 15, fontWeight: '500' }}>
        {label}
      </Text>
    </Box>
  );
  return (
    <Column
      verticalArrangement="center"
      modifiers={[fillMaxSize(), background('#1C1C20'), cornerRadius(24), padding(12, 12, 12, 12)]}
    >
      {action('Anotar gasto', 'expense', accent, onAccent)}
      <Spacer modifiers={[height(8)]} />
      {action('Anotar ingreso', 'income', '#38383F', '#EFEEF2')}
    </Column>
  );
};
