import { sql } from 'drizzle-orm';
import { text } from 'drizzle-orm/sqlite-core';

import { users } from './auth';

/** The user a row belongs to. */
export const ownerId = () =>
  text('user_id')
    .notNull()
    .references(() => users.id);

/** The moment it was saved, which sets the order inside a day. */
export const createdAt = () =>
  text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`);
