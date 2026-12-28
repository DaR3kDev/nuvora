import { type QueryObserverOptions, useQueries } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { budgetsQuery } from '~/entities/budget';
import { salaryMonthQuery } from '~/entities/salary-plan';
import { useCurrentMonth } from '~/entities/session';
import { summaryQuery } from '~/entities/summary';
import { transactionsQuery } from '~/entities/transaction';
import { transfersQuery } from '~/entities/transfer';
import { shiftMonth } from '~/shared/lib';

import { useMonth } from './use-month';

/** Lets what is on screen ask first. */
const WAIT = 1000;

/** Asks for the months next to the chosen one before they are wanted, so they open at once. */
export function usePreparedMonths() {
  const { month } = useMonth();
  const current = useCurrentMonth();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), WAIT);
    return () => clearTimeout(timer);
  }, []);

  // The months to come are almost always empty.
  const near = [shiftMonth(month, -1), shiftMonth(month, 1)].filter((other) => other <= current);
  useQueries({
    queries: near.flatMap((other) =>
      (
        [
          summaryQuery(other),
          transactionsQuery(other),
          transfersQuery(other),
          salaryMonthQuery(other),
          budgetsQuery(other),
        ] as QueryObserverOptions[]
      ).map((query) => ({
        ...query,
        enabled: ready,
        refetchOnWindowFocus: false,
        // Nobody reads them here: their answers do not need to draw anything again.
        notifyOnChangeProps: [],
      })),
    ),
  });
}
