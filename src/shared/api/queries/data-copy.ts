import type { ReactNode } from 'react';

type Props = { userId: string | null; children: ReactNode };

/** Only on phones. A browser can be shared, so nothing stays in it. */
export function DataCopy({ children }: Props) {
  return children;
}
