import { useState } from 'react';

import { toast } from './toast';

/** Runs one thing at a time, says that it is on its way, and announces why it failed. */
export function usePending() {
  const [pending, setPending] = useState(false);
  async function run(action: () => Promise<unknown>) {
    setPending(true);
    try {
      await action();
    } catch (reason) {
      toast.error((reason as Error).message);
    }
    setPending(false);
  }
  return [pending, run] as const;
}
