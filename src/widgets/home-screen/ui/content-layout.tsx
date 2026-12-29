import { Box, Column, LazyColumn, LinearProgressIndicator, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  size,
} from '@expo/ui/jetpack-compose/modifiers';

import type { WidgetContent } from '../model/content';
import type { WidgetLook } from '../model/look';

/**
 * Drawn by Jetpack Glance, outside the app: it cannot use anything declared out of the function.
 * Always dark, because Android does not redraw it when the mode changes. The only color is the one
 * chosen in the app, for what measures money and the button that records it. The list scrolls, so
 * every size of the widget can reach all of it, and the smallest one, 110 high, still fits the figure.
 */
export const contentLayout = ({
  title,
  amount,
  note,
  share,
  lines,
  url,
  addUrl,
  accent = '#B99FFF',
  onAccent = '#1C0F45',
}: WidgetContent & Partial<WidgetLook>) => {
  'widget';
  const surface = '#1C1C20';
  const track = '#38383F';
  const text = '#EFEEF2';
  const secondary = '#A5A2AD';
  const warning = '#FF8F72';
  const empty = amount === null && lines.length === 0;
  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background(surface),
        cornerRadius(24),
        padding(16, 12, 16, 12),
        openURL(url),
      ]}
    >
      <Column modifiers={[fillMaxSize()]}>
        <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
          <Column modifiers={[fillMaxWidth(), padding(0, 0, addUrl ? 56 : 0, 0)]}>
            <Text color={empty ? secondary : text} maxLines={1} style={{ fontSize: 14 }}>
              {title}
            </Text>
            <Text
              color={empty ? text : secondary}
              maxLines={empty ? 3 : 1}
              style={{ fontSize: empty ? 16 : 12 }}
            >
              {note}
            </Text>
          </Column>
          {addUrl && (
            <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
              <Box
                contentAlignment="center"
                modifiers={[size(48, 48), background(accent), cornerRadius(16), openURL(addUrl)]}
              >
                <Text color={onAccent} maxLines={1} style={{ fontSize: 24 }}>
                  +
                </Text>
              </Box>
            </Box>
          )}
        </Box>
        {amount !== null && (
          <Text
            color={text}
            maxLines={1}
            style={{ fontSize: amount.length > 13 ? 22 : 28, fontWeight: '500' }}
          >
            {amount}
          </Text>
        )}
        {share && (
          <Column modifiers={[fillMaxWidth(), padding(0, 8, 0, 0)]}>
            <LinearProgressIndicator
              progress={share.percent / 100}
              color={accent}
              trackColor={track}
              modifiers={[fillMaxWidth(), height(8)]}
            />
            <Text
              color={secondary}
              maxLines={1}
              modifiers={[padding(0, 4, 0, 0)]}
              style={{ fontSize: 12 }}
            >
              {share.text}
            </Text>
          </Column>
        )}
        {lines.length > 0 && (
          <LazyColumn modifiers={[fillMaxSize(), padding(0, 4, 0, 0)]}>
            {lines.map((line) => (
              <Column
                key={line.url + line.name}
                modifiers={[fillMaxWidth(), padding(0, 8, 0, 4), openURL(line.url)]}
              >
                <Box contentAlignment="centerStart" modifiers={[fillMaxWidth()]}>
                  {/* Glance has no weights here: the name leaves room for the figure, about eight a letter. */}
                  <Text
                    color={text}
                    maxLines={1}
                    modifiers={[padding(0, 0, line.detail.length * 8 + 8, 0)]}
                    style={{ fontSize: 14 }}
                  >
                    {line.name}
                  </Text>
                  <Box contentAlignment="centerEnd" modifiers={[fillMaxWidth()]}>
                    <Text
                      color={text}
                      maxLines={1}
                      modifiers={[background(surface), padding(8, 0, 0, 0)]}
                      style={{ fontSize: 14, fontWeight: '500' }}
                    >
                      {line.detail}
                    </Text>
                  </Box>
                </Box>
                {line.percent !== null && (
                  <Box modifiers={[fillMaxWidth(), padding(0, 4, 0, 4)]}>
                    <LinearProgressIndicator
                      progress={line.percent / 100}
                      color={line.warns ? warning : accent}
                      trackColor={track}
                      modifiers={[fillMaxWidth(), height(4)]}
                    />
                  </Box>
                )}
                {line.hint && (
                  <Text
                    color={line.warns ? warning : secondary}
                    maxLines={1}
                    style={{ fontSize: 12 }}
                  >
                    {line.hint}
                  </Text>
                )}
              </Column>
            ))}
          </LazyColumn>
        )}
      </Column>
    </Box>
  );
};
