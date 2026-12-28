/** The accounts, pockets or anything else with a name, as options to choose from. */
export const toOptions = (items: readonly { id: string; name: string }[]) =>
  items.map(({ id, name }) => ({ value: id, label: name }));
