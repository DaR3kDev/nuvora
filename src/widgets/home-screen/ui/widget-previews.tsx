import { Text, View } from 'react-native';

import { useWidgetSettings, widgetTopics } from '~/entities/home-widgets';
import { Glide, Section } from '~/shared/ui';

import type { WidgetContent } from '../model/content';
import { useWidgetLook } from '../model/look';
import { useWidgetContents } from '../model/use-widget-contents';

/** The widgets that are turned on, with what they show now on the home screen. */
export function WidgetPreviews({ userId }: { userId: string }) {
  const { shown } = useWidgetSettings(userId);
  const contents = useWidgetContents(userId);
  if (shown.length === 0) return null;
  return (
    <Glide>
      <Section title="Así se ven">
        <View className="gap-4">
          {widgetTopics.map((topic) => {
            const content = shown.includes(topic) && contents[topic];
            return (
              content && (
                <Glide key={topic}>
                  <WidgetPreview content={content} />
                </Glide>
              )
            );
          })}
        </View>
      </Section>
    </Glide>
  );
}

/** Same sizes and colors as `content-layout.tsx`, which only Android can draw: change both. */
export function WidgetPreview({ content }: { content: WidgetContent }) {
  const { accent, onAccent } = useWidgetLook();
  const { title, amount, note, share, lines, addUrl } = content;
  const empty = amount === null && lines.length === 0;
  return (
    <View className="rounded-3xl bg-[#1C1C20] px-4 py-3">
      <View className="flex-row items-center gap-2">
        <View className="flex-1">
          <Text className={`text-sm ${empty ? 'text-[#A5A2AD]' : 'text-[#EFEEF2]'}`}>{title}</Text>
          <Text className={empty ? 'text-base text-[#EFEEF2]' : 'text-xs text-[#A5A2AD]'}>
            {note}
          </Text>
        </View>
        {addUrl && (
          <View
            className="size-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: accent }}
          >
            <Text className="text-2xl" style={{ color: onAccent }}>
              +
            </Text>
          </View>
        )}
      </View>
      {amount !== null && (
        <Text
          numberOfLines={1}
          className={`font-medium text-[#EFEEF2] ${amount.length > 13 ? 'text-[22px]' : 'text-[28px]'}`}
        >
          {amount}
        </Text>
      )}
      {share && (
        <View className="gap-1 pt-2">
          <Bar percent={share.percent} color={accent} height={8} />
          <Text className="text-xs text-[#A5A2AD]">{share.text}</Text>
        </View>
      )}
      <View className="pt-1">
        {lines.map(({ name, detail, percent, hint, warns, url }) => (
          <View key={url + name} className="gap-1 pt-2 pb-1">
            <View className="flex-row gap-2">
              <Text numberOfLines={1} className="flex-1 text-sm text-[#EFEEF2]">
                {name}
              </Text>
              <Text className="text-sm font-medium text-[#EFEEF2]">{detail}</Text>
            </View>
            {percent !== null && (
              <Bar percent={percent} color={warns ? '#FF8F72' : accent} height={4} />
            )}
            {hint && (
              <Text className={`text-xs ${warns ? 'text-[#FF8F72]' : 'text-[#A5A2AD]'}`}>
                {hint}
              </Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

function Bar({ percent, color, height }: { percent: number; color: string; height: number }) {
  return (
    <View className="overflow-hidden rounded-full bg-[#38383F]" style={{ height }}>
      <View
        className="h-full rounded-full"
        style={{ width: `${percent}%`, backgroundColor: color }}
      />
    </View>
  );
}
