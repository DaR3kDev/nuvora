import { randomUUID } from 'expo-crypto';
import { useState } from 'react';

/** The id of the record being edited, or one for the new record that lasts as long as the form. */
export function useRecordId(id?: string) {
  const [newId] = useState(randomUUID);
  return id ?? newId;
}
