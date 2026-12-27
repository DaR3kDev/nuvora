import { router, Stack } from 'expo-router';

import { type Category, CategorySymbol, useCategories } from '~/entities/category';
import {
  Button,
  FormScreen,
  List,
  ListRow,
  LoadStatus,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

const open = (id: string) => router.push({ pathname: '/category/[id]', params: { id } });

export function CategoriesPage() {
  const categories = useCategories();
  const { data, error, refetch } = categories;

  return (
    <FormScreen>
      <Stack.Screen options={{ title: 'Categorías' }} />
      <StaleNotice queries={[categories]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <>
          <CategoryList title="Gastos" categories={data.filter(({ type }) => type === 'expense')} />
          <CategoryList
            title="Ingresos"
            categories={data.filter(({ type }) => type === 'income')}
          />
          <Button label="Crear categoría" variant="secondary" onPress={() => open('new')} />
        </>
      )}
    </FormScreen>
  );
}

function CategoryList({ title, categories }: { title: string; categories: Category[] }) {
  return (
    <Section title={title}>
      {categories.length === 0 ? (
        <Text color="textSecondary">No hay categorías de este tipo.</Text>
      ) : (
        <List>
          {categories.map(({ id, name, icon }) => (
            <ListRow
              key={id}
              title={name}
              leading={<CategorySymbol icon={icon} color="textSecondary" />}
              onPress={() => open(id)}
            />
          ))}
        </List>
      )}
    </Section>
  );
}
