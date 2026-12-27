import { Stack, useLocalSearchParams } from 'expo-router';

import { useCategory } from '~/entities/category';
import { CategoryForm } from '~/features/save-category';
import { useClose } from '~/shared/lib';
import { FormScreen, LoadStatus } from '~/shared/ui';

export function CategoryEditorPage() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id === 'new' ? null : params.id;
  const { data, error, refetch } = useCategory(id);
  const close = useClose('/categories');

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Editar categoría' : 'Nueva categoría' }} />
      {id && !data ? (
        <LoadStatus error={error?.message} onRetry={refetch} />
      ) : (
        <CategoryForm category={data} onDone={close} />
      )}
    </FormScreen>
  );
}
