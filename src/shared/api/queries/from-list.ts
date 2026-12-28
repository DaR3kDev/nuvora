import type { QueryKey } from '@tanstack/react-query';

import { queryClient } from './query-client';

/**
 * Options for the query of one record. Opens at once with what its list already has, unless the
 * list is about to change. The copy is dropped on leaving, so a form never starts from an old one.
 */
export function fromList<T extends { id: string }>(listKey: QueryKey, id: string | null) {
  const find = () => {
    for (const { state } of queryClient.getQueryCache().findAll({ queryKey: listKey })) {
      if (state.isInvalidated) continue;
      const record = (state.data as T[] | undefined)?.find((item) => item.id === id);
      if (record) return { record, time: state.dataUpdatedAt };
    }
  };
  return {
    initialData: () => find()?.record,
    initialDataUpdatedAt: () => find()?.time,
    gcTime: 0,
  };
}
