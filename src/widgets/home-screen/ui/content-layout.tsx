import { Box, Column, LazyColumn, LinearProgressIndicator, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  openURL,
  padding,
} from '@expo/ui/jetpack-compose/modifiers';

import type { WidgetContent } from '../model/content';

/**
 * Drawn by Jetpack Glance, outside the app: it cannot use anything declared out of the function.
 * The violet is the same in light and dark mode because Android does not redraw it when the mode
 * changes. The list scrolls, so every size of the widget can reach all of it.
 */
export const contentLayout = ({ title, amount, note, lines, url }: WidgetContent) => {
  'widget';
  const text = '#F6F2FF';
  const secondary = '#D3C6FA';
  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background('#3E2784'),
        cornerRadius(24),
        padding(16, 14, 16, 14),
        openURL(url),
      ]}
    >
      <Column modifiers={[fillMaxSize()]}>
        <Text color={secondary} maxLines={1} style={{ fontSize: 14 }}>
          {title}
        </Text>
        {amount !== null && (
          <Text
            color={text}
            maxLines={1}
            style={{ fontSize: amount.length > 13 ? 20 : 28, fontWeight: 'bold' }}
          >
            {amount}
          </Text>
        )}
        <Text color={secondary} maxLines={2} style={{ fontSize: 12 }}>
          {note}
        </Text>
        {lines.length > 0 && (
          <LazyColumn modifiers={[fillMaxSize()]}>
            {lines.map((line) => (
              <Column
                key={line.url + line.name}
                modifiers={[fillMaxWidth(), padding(0, 10, 0, 0), openURL(line.url)]}
              >
                <Text color={text} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>
                  {line.name}
                </Text>
                {line.percent !== null && (
                  <LinearProgressIndicator
                    progress={line.percent / 100}
                    color="#B99FFF"
                    trackColor="#5B43A6"
                    modifiers={[fillMaxWidth(), padding(0, 4, 0, 4)]}
                  />
                )}
                <Text color={secondary} maxLines={1} style={{ fontSize: 13 }}>
                  {line.detail}
                </Text>
              </Column>
            ))}
          </LazyColumn>
        )}
      </Column>
    </Box>
  );
};
