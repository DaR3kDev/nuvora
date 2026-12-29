import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatDate, monthGrid, today } from '../../lib/date';
import { MonthPicker } from '../actions/month-picker';
import { Pop, SlideOnChange } from '../motion';
import { Text } from '../text/text';

const weekdays = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

type Props = {
  /** YYYY-MM-DD, or empty while there is none. */
  value: string;
  onChange: (day: string) => void;
};

/** A month at a time, to touch the day instead of writing it. */
export function Calendar({ value, onChange }: Props) {
  const now = today();
  const [month, setMonth] = useState((value || now).slice(0, 7));
  return (
    <View className="gap-1 rounded-2xl bg-popover px-4 pt-2 pb-4">
      <MonthPicker month={month} onChange={setMonth} />
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.week}>
        {weekdays.map((name) => (
          <Text key={name} variant="small" color="textSecondary" style={styles.name}>
            {name}
          </Text>
        ))}
      </View>
      <SlideOnChange value={month} style={styles.weeks}>
        {monthGrid(month).map((week) => (
          <View key={week.find(Boolean)} style={styles.week}>
            {week.map((day, index) =>
              day ? (
                <Day
                  key={day}
                  day={day}
                  chosen={day === value}
                  isToday={day === now}
                  onPress={() => onChange(day)}
                />
              ) : (
                // biome-ignore lint/suspicious/noArrayIndexKey: an empty place never moves
                <View key={index} style={styles.day} />
              ),
            )}
          </View>
        ))}
      </SlideOnChange>
    </View>
  );
}

type DayProps = { day: string; chosen: boolean; isToday: boolean; onPress: () => void };

function Day({ day, chosen, isToday, onPress }: DayProps) {
  const look = chosen
    ? 'bg-foreground'
    : isToday
      ? 'bg-secondary'
      : 'hover:bg-secondary active:bg-secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isToday ? `Hoy, ${formatDate(day)}` : formatDate(day)}
      accessibilityState={{ selected: chosen }}
      aria-selected={chosen}
      onPress={onPress}
      style={styles.day}
    >
      <Pop active={chosen} className={`size-10 items-center justify-center rounded-full ${look}`}>
        <Text color={chosen ? 'onInk' : 'text'} className="tabular-nums">
          {Number(day.slice(8))}
        </Text>
      </Pop>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  weeks: { gap: 4 },
  week: { flexDirection: 'row' },
  name: { flex: 1, textAlign: 'center' },
  day: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
});
