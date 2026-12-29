import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useBudgets } from '~/entities/budget';
import { useCurrentMonth } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { formatMonth, shiftMonth, useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import { setPreferences } from '~/shared/preferences';
import {
  Button,
  Card,
  EmptyState,
  FormScreen,
  Loaded,
  LoadQueries,
  MonthPicker,
  ProgressBar,
  RabbitFace,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

import { monthStory } from '../model/story';

/** How the last month that ended went, or any other. */
export function MonthSummaryPage() {
  const navigation = useAppNavigation();
  const last = shiftMonth(useCurrentMonth(), -1);
  const [month, setMonth] = useState(last);
  const beforeMonth = shiftMonth(month, -1);
  const summary = useSummary(month);
  const before = useSummary(beforeMonth);
  const budgets = useBudgets(month);
  const money = useMoney();
  // Seen here, the first screen does not offer it again.
  useEffect(() => {
    setPreferences({ summarySeen: last });
  }, [last]);

  const queries = [summary, before, budgets];
  const story =
    summary.data &&
    before.data &&
    budgets.data &&
    monthStory(
      {
        summary: summary.data,
        before: before.data,
        beforeName: formatMonth(beforeMonth).split(' ')[0].toLowerCase(),
        budgets: budgets.data,
      },
      money,
    );
  return (
    <FormScreen>
      <StaleNotice queries={queries} />
      <MonthPicker month={month} onChange={setMonth} />
      {story === undefined ? (
        <LoadQueries queries={queries} />
      ) : story === null ? (
        <EmptyState
          title="Nada anotado este mes"
          detail="Cuando registres ingresos o gastos, verás aquí cómo te fue."
        />
      ) : (
        <Loaded key={month}>
          <View className="flex-row items-center gap-4">
            <RabbitFace face={story.good ? 'party' : 'waiting'} size={72} />
            <View className="flex-1">
              <Text color="textSecondary">
                {story.good ? 'Te quedaron' : 'Salió más de lo que entró'}
              </Text>
              <Text variant="display" adjustsFontSizeToFit numberOfLines={1}>
                {money(Math.abs(story.left))}
              </Text>
            </View>
          </View>
          <Card>
            <Flow label="Entró" total={summary.data?.income ?? 0} other={summary.data?.expense} />
            <View className="h-4" />
            <Flow label="Salió" total={summary.data?.expense ?? 0} other={summary.data?.income} />
          </Card>
          <Section title="En pocas palabras">
            <Card>
              <View className="gap-3">
                {story.sentences.map((sentence) => (
                  <Text key={sentence}>{sentence}</Text>
                ))}
              </View>
            </Card>
          </Section>
          <Button
            label="Comparar meses"
            variant="secondary"
            onPress={() => navigation.navigate('Compare')}
          />
        </Loaded>
      )}
    </FormScreen>
  );
}

/** What came in or went out, next to the other one. */
function Flow({ label, total, other = 0 }: { label: string; total: number; other?: number }) {
  const money = useMoney();
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text>{label}</Text>
        <Text variant="amount">{money(total)}</Text>
      </View>
      <ProgressBar
        percent={(total / Math.max(total, other, 1)) * 100}
        label={label}
        tone={label === 'Entró' ? 'accent' : 'neutral'}
      />
    </View>
  );
}
