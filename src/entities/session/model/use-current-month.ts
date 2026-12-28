import { monthAt, useToday } from '~/shared/lib';

import { useSession } from '../api/session';

/** Day of the month on which it starts for the user. */
export const useMonthStart = () => useSession().user?.monthStart ?? 1;

/** The month of today, with the start the user chose. */
export const useCurrentMonth = () => monthAt(useToday(), useMonthStart());
