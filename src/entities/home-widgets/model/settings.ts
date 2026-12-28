import * as z from 'zod';

/** What each home screen widget may show. */
export const widgetTopics = [
  'balance',
  'payments',
  'expenses',
  'salary',
  'goals',
  'favorites',
] as const;
export type WidgetTopic = (typeof widgetTopics)[number];

export const widgetSettingsSchema = z.object({
  /** The choice belongs to one user. */
  userId: z.string(),
  shown: z.array(z.enum(widgetTopics)),
  favoritePocketIds: z.array(z.string()),
});
export type WidgetSettings = z.infer<typeof widgetSettingsSchema>;
