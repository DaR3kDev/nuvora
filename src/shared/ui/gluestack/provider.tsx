import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import type { ReactNode } from 'react';

/** Draws gluestack-ui's dialogs over its children. The colors follow the system by themselves. */
export function GluestackProvider({ children }: { children: ReactNode }) {
  return <OverlayProvider>{children}</OverlayProvider>;
}
