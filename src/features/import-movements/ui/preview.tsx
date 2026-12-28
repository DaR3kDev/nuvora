import type { Account } from '~/entities/account';
import type { Category } from '~/entities/category';
import { countOf, formatDate, useMoney } from '~/shared/lib';
import { List, ListRow, Section, Text } from '~/shared/ui';

import type { Plan } from '../model/to-movements';

const SHOWN = 5;

const nameOf = (list: { id: string; name: string }[], id: string) =>
  list.find((one) => one.id === id)?.name;

type Props = Pick<Plan, 'rows' | 'skipped'> & {
  accounts: Account[];
  categories: Category[];
};

/** How the first rows would look, and why others are left out. */
export function Preview({ rows, skipped, accounts, categories }: Props) {
  const money = useMoney();
  return (
    <>
      {rows.length > 0 && (
        <Section title="Así quedarían">
          <List>
            {rows.slice(0, SHOWN).map((row, index) => (
              <ListRow
                // biome-ignore lint/suspicious/noArrayIndexKey: the rows of a file have no other name.
                key={index}
                title={row.note || (nameOf(categories, row.categoryId) ?? 'Sin categoría')}
                detail={[
                  formatDate(row.date),
                  nameOf(categories, row.categoryId),
                  nameOf(accounts, row.accountId),
                ]
                  .filter(Boolean)
                  .join(', ')}
                trailing={
                  <Text variant="amount" color={row.type === 'income' ? 'income' : 'text'}>
                    {row.type === 'income' ? '+ ' : ''}
                    {money(row.amount)}
                  </Text>
                }
              />
            ))}
          </List>
          {rows.length > SHOWN && (
            <Text variant="small" color="textSecondary">
              Y {rows.length - SHOWN} más.
            </Text>
          )}
        </Section>
      )}
      {skipped.size > 0 && (
        <Section title="No se importan">
          {[...skipped].map(([reason, total]) => (
            <Text key={reason} color="textSecondary">
              {countOf(total, 'fila', 'filas')}: {reason.charAt(0).toLowerCase() + reason.slice(1)}
            </Text>
          ))}
        </Section>
      )}
    </>
  );
}
