import { refreshAll } from './query-client';
import { request } from './request';

/**
 * Creates or updates a record. The form picks the `id` of a new one before sending it, so pressing
 * "Guardar" again after a lost connection cannot create it twice. It does not wait for the refresh:
 * the form closes as soon as the server answers.
 */
export async function saveRecord(path: string, id: string, isNew: boolean, input: object) {
  if (isNew) await request(path, { method: 'POST', body: { ...input, id } });
  else await request(`${path}/${encodeURIComponent(id)}`, { method: 'PUT', body: input });
  refreshAll();
}

export async function deleteRecord(path: string, id: string) {
  await request(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  refreshAll();
}
