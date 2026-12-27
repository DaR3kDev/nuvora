/** What the phone will show, and when. Without amounts: it can appear on the locked screen. */
export type Reminder = { title: string; body: string } & (
  | { date: Date; hour?: undefined }
  /** Every day at this hour. */
  | { hour: number; date?: undefined }
);
