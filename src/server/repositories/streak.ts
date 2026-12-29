import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { quietDaySchema, type Streak, streakOf } from '~/entities/streak/model/streak';
import { daySchema } from '~/shared/lib/fields';

import { getDb } from '../db/client';
import { quietDays, transactions } from '../db/schema';
import { HttpError } from '../http/route';
import { parse } from '../http/validate';
import { bogotaToday } from '../rules/today';

/** Days to look back. Almost nobody needs the second one, which is the longest that is counted. */
const WINDOWS = [60, 1100];

/** What Nuvora wrote by itself, or read from a file, is not something the person did that day. */
const byHand = sql`substr(${transactions.id}, -11) <> '_' || ${transactions.date}
  AND substr(${transactions.id}, 1, 7) <> 'import_'`;

const daysBefore = (day: string, days: number) =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);

async function countSince(userId: string, since: string, today: string) {
  const [written, quiet] = await getDb().batch([
    getDb()
      .selectDistinct({ date: transactions.date })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.date, since),
          lte(transactions.date, today),
          byHand,
        ),
      ),
    getDb()
      .select({ date: quietDays.date })
      .from(quietDays)
      .where(and(eq(quietDays.userId, userId), gte(quietDays.date, since))),
  ]);
  return streakOf(
    [...written, ...quiet].map(({ date }) => date),
    today,
  );
}

export const streakRepository = {
  /** The one that is alive on a day, which the phone says: it knows where it is. */
  async get(userId: string, day: string): Promise<Streak> {
    const today = parse(daySchema, day);
    let streak: Streak = { days: 0, today: false };
    for (const days of WINDOWS) {
      streak = await countSince(userId, daysBefore(today, days), today);
      if (streak.days < days) break;
    }
    return streak;
  },

  async markQuiet(userId: string, body: unknown) {
    const { date } = parse(quietDaySchema, body);
    // Only today, wherever the phone is: the days before are already what they were.
    if (date < bogotaToday(-1) || date > bogotaToday(1)) {
      throw new HttpError(400, 'Solo puedes marcar el día de hoy.');
    }
    await getDb().insert(quietDays).values({ userId, date }).onConflictDoNothing();
    return this.get(userId, date);
  },
};
