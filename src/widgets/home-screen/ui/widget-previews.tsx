import { Text, View } from 'react-native';

import { useWidgetSettings, widgetTopics } from '~/entities/home-widgets';
import { Glide, Section } from '~/shared/ui';

import type { WidgetContent } from '../model/content';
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
  const { title, amount, note, lines } = content;
  return (
    <View className="rounded-3xl bg-[#3E2784] px-4 py-3.5">
      <Text className="text-sm text-[#D3C6FA]">{title}</Text>
      {amount !== null && (
        <Text
          numberOfLines={1}
          className={`font-bold text-[#F6F2FF] ${amount.length > 13 ? 'text-xl' : 'text-[28px] leading-9'}`}
        >
          {amount}
        </Text>
      )}
      <Text className="text-xs text-[#D3C6FA]">{note}</Text>
      {lines.map(({ name, detail, percent, url }) => (
        <View key={url + name} className="pt-2.5">
          <Text numberOfLines={1} className="text-[15px] font-bold text-[#F6F2FF]">
            {name}
          </Text>
          {percent !== null && (
            <View className="my-1 h-1 overflow-hidden rounded-full bg-[#5B43A6]">
              <View className="h-1 bg-[#B99FFF]" style={{ width: `${percent}%` }} />
            </View>
          )}
          <Text numberOfLines={1} className="text-[13px] text-[#D3C6FA]">
            {detail}
          </Text>
        </View>
      ))}
    </View>
  );
}
