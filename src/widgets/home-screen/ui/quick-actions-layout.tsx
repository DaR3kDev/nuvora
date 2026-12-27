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

/** Two shortcuts to the form. They show no data, and the app still asks to unlock first. */
export const quickActionsLayout = () => {
  'widget';
  const action = (label: string, type: string, color: string, textColor: string) => (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxWidth(),
        height(48),
        background(color),
        cornerRadius(18),
        openURL(`nuvora://transaction/new?type=${type}`),
      ]}
    >
      <Text color={textColor} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>
        {label}
      </Text>
    </Box>
  );
  return (
    <Column
      verticalArrangement="center"
      modifiers={[fillMaxSize(), background('#3E2784'), cornerRadius(24), padding(12, 12, 12, 12)]}
    >
      {action('Anotar gasto', 'expense', '#F6F2FF', '#3E2784')}
      <Spacer modifiers={[height(8)]} />
      {action('Anotar ingreso', 'income', '#5B43A6', '#F6F2FF')}
    </Column>
  );
};
