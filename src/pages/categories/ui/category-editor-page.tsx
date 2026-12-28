import { useCategory } from '~/entities/category';
import { CategoryForm } from '~/features/save-category';
import { type ScreenProps, savedId } from '~/shared/navigation';
import { FormScreen, Loaded, LoadStatus } from '~/shared/ui';

export function CategoryEditorPage({ route, navigation }: ScreenProps<'Category'>) {
  const { params } = route;
  const id = savedId(params.id);
  const { data, error, refetch } = useCategory(id);

  return (
    <FormScreen>
      {id && !data ? (
        <LoadStatus shape="form" error={error?.message} onRetry={refetch} />
      ) : (
        <Loaded>
          <CategoryForm category={data} onDone={navigation.goBack} />
        </Loaded>
      )}
    </FormScreen>
  );
}
