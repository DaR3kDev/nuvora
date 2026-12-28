import { type AnyColumn, sql } from 'drizzle-orm';

/** To order by a name, without telling capital letters apart. */
export const byName = (column: AnyColumn) => sql`${column} COLLATE NOCASE`;
