import type { Client } from '@libsql/client/web';
import { createClient } from '@libsql/client/web';
import { drizzle } from 'drizzle-orm/libsql/web';
import * as schema from './schema';

export type Db = ReturnType<typeof connect>;
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

let db: Db | undefined;

/** Server only. Connects on first use and reuses the client afterwards. */
export function getDb(): Db {
  db ??= connect();
  return db;
}

function connect() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error('TURSO_DATABASE_URL is not set');
  const client = url.startsWith('file:')
    ? openFile(url)
    : createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  return drizzle(client, { schema });
}

/** Local files need libSQL's native driver. Metro cannot bundle it, so Node loads it directly. */
function openFile(url: string): Client {
  const { getBuiltinModule } = process as unknown as {
    getBuiltinModule(id: 'node:module'): {
      createRequire(path: string): (id: string) => { createClient: typeof createClient };
    };
  };
  const load = getBuiltinModule('node:module').createRequire(`${process.cwd()}/package.json`);
  return load('@libsql/client').createClient({ url });
}
