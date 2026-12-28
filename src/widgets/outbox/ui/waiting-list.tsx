import { useState } from 'react';
import { View } from 'react-native';

import { outbox, useOutbox } from '~/shared/api';
import { formatDay, useMoney, useToday } from '~/shared/lib';
import { Appear, Button, DeleteButton, List, ListRow, Section, Text } from '~/shared/ui';

/** What was recorded without a connection. Nothing when there is none. */
export function WaitingList() {
  const money = useMoney();
  const today = useToday();
  const items = useOutbox();
  const [trying, setTrying] = useState(false);
  if (items.length === 0) return null;
  const waiting = items.some(({ problem }) => !problem);

  async function retry() {
    setTrying(true);
    await outbox.sendAll();
    setTrying(false);
  }

  return (
    <Appear>
      <Section title="Por enviar">
        <List>
          {items.map(({ id, title, amount, date }) => (
            <ListRow
              key={id}
              title={title}
              detail={formatDay(date, today)}
              trailing={<Text variant="amount">{money(Math.abs(amount))}</Text>}
            />
          ))}
        </List>
        {waiting && (
          <>
            <Text color="textSecondary">
              Están guardados en este teléfono y se envían solos al volver la conexión. Tus saldos
              todavía no los cuentan.
            </Text>
            <Button
              label={trying ? 'Enviando…' : 'Enviar ahora'}
              variant="secondary"
              disabled={trying}
              onPress={retry}
            />
          </>
        )}
        {items.map(
          ({ id, title, problem }) =>
            problem && (
              <View key={id} className="gap-2">
                <Text color="expense" accessibilityRole="alert">
                  No se pudo guardar «{title}». {problem}
                </Text>
                <DeleteButton
                  label="Descartar"
                  title={`¿Descartar «${title}»?`}
                  detail="No se guardará. Si lo necesitas, regístralo de nuevo."
                  onDelete={() => outbox.discard(id)}
                />
              </View>
            ),
        )}
      </Section>
    </Appear>
  );
}
