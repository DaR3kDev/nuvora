import type { ReactNode } from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/** iOS shows modal screens above the app's views, and most forms are one. */
export function ToastLayer({ children }: { children: ReactNode }) {
  return <FullWindowOverlay>{children}</FullWindowOverlay>;
}
