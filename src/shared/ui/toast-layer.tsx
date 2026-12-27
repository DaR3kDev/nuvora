import type { ReactNode } from 'react';

/** Where the notices are drawn. On iOS it is a window of its own: see `toast-layer.ios.tsx`. */
export function ToastLayer({ children }: { children: ReactNode }) {
  return children;
}
