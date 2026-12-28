import { CategorySymbol } from '~/entities/category';
import { frequencyLabels, type Recurring, useRecurringList } from '~/entities/recurring';
import { formatDate, useMoney } from '~/shared/lib';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  EmptyState,
  FormScreen,
  Landscape,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  RowIcon,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

export function RecurringListPage() {
  const navigation = useAppNavigation();
  const recurring = useRecurringList();
  const { data, error, refetch } = recurring;
  const active = data?.filter((item) => item.active) ?? [];
  const paused = data?.filter((item) => !item.active) ?? [];

  return (
    <FormScreen>
      <StaleNotice queries={[recurring]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          {data.length === 0 ? (
            <EmptyState
              picture={<Landscape place="trail" />}
              title="Anótalo una sola vez"
              detail="Arriendo, servicios, suscripciones o tu salario: Nuvora los registra en su fecha."
            />
          ) : (
            <Text color="textSecondary">
              Se registran al abrir Nuvora, con la fecha que les toca.
            </Text>
          )}
          {active.length > 0 && <Items items={active} />}
          {paused.length > 0 && (
            <Section title="En pausa">
              <Items items={paused} />
            </Section>
          )}
          <Button
            label="Crear"
            variant={data.length === 0 ? 'primary' : 'secondary'}
            onPress={() => navigation.navigate('Recurring', { id: 'new' })}
          />
        </Loaded>
      )}
    </FormScreen>
  );
}

function Items({ items }: { items: Recurring[] }) {
  const navigation = useAppNavigation();
  const money = useMoney();
  return (
    <List>
      {items.map(
        ({ id, type, note, categoryName, categoryIcon, amount, frequency, date, active }) => (
          <ListRow
            key={id}
            leading={
              <RowIcon>
                <CategorySymbol icon={categoryIcon} color="textSecondary" />
              </RowIcon>
            }
            title={note || categoryName}
            detail={
              active
                ? `Próximo: ${formatDate(date).replace(/ de \d+$/, '')}, ${frequencyLabels[frequency].toLowerCase()}`
                : frequencyLabels[frequency]
            }
            trailing={
              <Text variant="amount" color={type === 'income' ? 'income' : 'text'}>
                {type === 'income' && '+ '}
                {money(amount)}
              </Text>
            }
            onPress={() => navigation.navigate('Recurring', { id })}
          />
        ),
      )}
    </List>
  );
}
