import { type Category, CategorySymbol, useCategories } from '~/entities/category';
import { useAppNavigation } from '~/shared/navigation';
import {
  Button,
  Columns,
  FormScreen,
  List,
  ListRow,
  Loaded,
  LoadStatus,
  RowIcon,
  Section,
  StaleNotice,
  Text,
} from '~/shared/ui';

export function CategoriesPage() {
  const navigation = useAppNavigation();
  const categories = useCategories();
  const { data, error, refetch } = categories;

  return (
    <FormScreen>
      <StaleNotice queries={[categories]} />
      {!data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          <Columns
            main={
              <CategoryList
                title="Gastos"
                categories={data.filter(({ type }) => type === 'expense')}
              />
            }
            aside={
              <>
                <CategoryList
                  title="Ingresos"
                  categories={data.filter(({ type }) => type === 'income')}
                />
                <Button
                  label="Crear categoría"
                  variant="secondary"
                  onPress={() => navigation.navigate('Category', { id: 'new' })}
                />
              </>
            }
          />
        </Loaded>
      )}
    </FormScreen>
  );
}

function CategoryList({ title, categories }: { title: string; categories: Category[] }) {
  const navigation = useAppNavigation();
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
              leading={
                <RowIcon>
                  <CategorySymbol icon={icon} color="textSecondary" />
                </RowIcon>
              }
              onPress={() => navigation.navigate('Category', { id })}
            />
          ))}
        </List>
      )}
    </Section>
  );
}
