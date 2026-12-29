// What the app knows and what the person chose, to read the file of a bank.

export const known = {
  accounts: [{ id: 'bank', name: 'Banco' }],
  categories: [
    { id: 'food', name: 'Alimentación', type: 'expense' as const },
    { id: 'other', name: 'Otros', type: 'expense' as const },
    { id: 'salary', name: 'Salario', type: 'income' as const },
  ],
};
export const chosen = {
  accountId: 'bank',
  expenseCategoryId: 'other',
  incomeCategoryId: 'salary',
  unsigned: 'expense' as const,
};
