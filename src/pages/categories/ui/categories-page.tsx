import { type Category, CategorySymbol, useCategories } from '~/entities/category';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  FormScreen,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

export function CategoriesPage() {
  const navigation = useAppNavigation();
  const open = (id: string) => navigation.navigate('Category', { id });
  const categories = useCategories();
  const { data, error, refetch } = categories;

  return (
    <FormScreen>
      <StaleNotice queries={[categories]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          <CategoryList title="Gastos" categories={data.filter(({ type }) => type === 'expense')} />
          <CategoryList
            title="Ingresos"
            categories={data.filter(({ type }) => type === 'income')}
          />
          <Button label="Crear categoría" variant="secondary" onPress={() => open('new')} />
        </Loaded>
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
