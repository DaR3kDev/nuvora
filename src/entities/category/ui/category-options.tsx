import type { Category } from '../model/category';
import { CategorySymbol } from './category-symbol';

/** The categories as options to choose from, each with its icon. */
export const categoryOptions = (categories: Category[]) =>
  categories.map(({ id, name, icon }) => ({
    value: id,
    label: name,
    icon: <CategorySymbol icon={icon} />,
  }));
