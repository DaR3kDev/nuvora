import { queryOptions } from '@tanstack/react-query';

import { recordPath, request } from '../request';
import { fromList } from './from-list';

/** Every record of a kind, such as "accounts". */
export const listQuery = <T>(kind: string, path: string) =>
  queryOptions({
    queryKey: [kind, 'list'],
    queryFn: ({ signal }) => request<T[]>(path, { signal }),
  });

/** One of them, or nothing while its `id` is `null`: the form of a new one. */
export const detailQuery = <T extends { id: string }>(
  kind: string,
  path: string,
  id: string | null,
) =>
  queryOptions({
    queryKey: [kind, 'detail', id],
    queryFn: ({ signal }) => request<T>(recordPath(path, id ?? ''), { signal }),
    enabled: id !== null,
    ...fromList<T>([kind, 'list'], id),
  });
