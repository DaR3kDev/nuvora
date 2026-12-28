import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import type * as z from 'zod';

/**
 * For the forms that do not keep their values as the schema reads them, such as a number that is
 * still text: `convert` runs before checking them.
 */
export function convertedResolver<Values extends FieldValues, Input extends FieldValues>(
  schema: z.ZodType<Input, Input>,
  convert: (values: Values) => Input,
): Resolver<Values, unknown, Input> {
  const resolver = zodResolver(schema);
  return async (values, context, options) =>
    // biome-ignore lint/suspicious/noExplicitAny: the schema reads the converted values
    resolver(convert(values), context, options as any) as any;
}
