import { useQuery } from '@tanstack/react-query';
import { queryClient, recordPath, request } from '~/shared/api';

import type { Device } from '../model/device';

const path = '/api/devices';
const queryKey = ['devices'];

/** Where this user is signed in, this device first. */
export const useDevices = () =>
  useQuery({ queryKey, queryFn: ({ signal }) => request<Device[]>(path, { signal }) });

/** `null` closes all of them except this one. */
export async function closeDevice(id: string | null) {
  try {
    await request(id === null ? path : recordPath(path, id), { method: 'DELETE' });
  } finally {
    // Also after a failure: it may have been closed already.
    await queryClient.invalidateQueries({ queryKey });
  }
}
