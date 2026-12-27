import type { ReactNode } from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/** iOS shows modal screens above the app's views, so covering them takes a window of its own. */
export function Overlay({ children }: { children: ReactNode }) {
  return <FullWindowOverlay>{children}</FullWindowOverlay>;
}
