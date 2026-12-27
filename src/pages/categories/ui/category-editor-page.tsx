import { useCategory } from '~/entities/category';
import { CategoryForm } from '~/features/save-category';
import type { ScreenProps } from '~/shared/navigation';
import { FormScreen, LoadStatus } from '~/shared/ui';

export function CategoryEditorPage({ route, navigation }: ScreenProps<'Category'>) {
  const { params } = route;
  const id = params.id === 'new' ? null : params.id;
  const { data, error, refetch } = useCategory(id);

  return (
    <FormScreen>
      {id && !data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <CategoryForm category={data} onDone={navigation.goBack} />
      )}
    </FormScreen>
  );
}
