import { defineConfig } from 'drizzle-kit';

// Loaded only by `bun run db:*`, on the developer's machine. Bun reads `.env` by itself.
const url = process.env.TURSO_DATABASE_URL;
if (!url) throw new Error('Falta TURSO_DATABASE_URL. Copia .env.example como .env y complétalo.');

export default defineConfig({
  dialect: 'turso',
  schema: './src/server/db/schema/index.ts',
  out: './drizzle',
  dbCredentials: { url, authToken: process.env.TURSO_AUTH_TOKEN },
});
