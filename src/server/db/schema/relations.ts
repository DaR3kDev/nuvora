import { relations } from 'drizzle-orm';
import { accounts } from './accounts';
import { categories } from './categories';
import { pocketMovements, pockets } from './pockets';
import { transactions } from './transactions';

export const accountsRelations = relations(accounts, ({ many }) => ({
  transactions: many(transactions),
  pockets: many(pockets),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  account: one(accounts, { fields: [transactions.accountId], references: [accounts.id] }),
  category: one(categories, { fields: [transactions.categoryId], references: [categories.id] }),
}));

export const pocketsRelations = relations(pockets, ({ one, many }) => ({
  account: one(accounts, { fields: [pockets.accountId], references: [accounts.id] }),
  incoming: many(pocketMovements, { relationName: 'to' }),
  outgoing: many(pocketMovements, { relationName: 'from' }),
}));

export const pocketMovementsRelations = relations(pocketMovements, ({ one }) => ({
  from: one(pockets, {
    fields: [pocketMovements.fromPocketId],
    references: [pockets.id],
    relationName: 'from',
  }),
  to: one(pockets, {
    fields: [pocketMovements.toPocketId],
    references: [pockets.id],
    relationName: 'to',
  }),
}));
