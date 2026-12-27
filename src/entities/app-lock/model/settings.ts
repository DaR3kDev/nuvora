import * as z from 'zod';

export const PIN_LENGTH = 6;

/** Minutes away from the app before it asks to unlock. Zero locks it as soon as it is left. */
export const lockDelays = [0, 1, 5, 15] as const;
export type LockDelay = (typeof lockDelays)[number];

export const lockSettingsSchema = z.object({
  /** The lock belongs to one user. `null` when the saved settings could not be read. */
  userId: z.string().nullable(),
  salt: z.string(),
  hash: z.string(),
  /** Whether to offer it. The fingerprint or face itself never leaves the system. */
  biometrics: z.boolean(),
  delay: z.union(lockDelays.map((minutes) => z.literal(minutes))),
});
export type LockSettings = z.infer<typeof lockSettingsSchema>;

function isPredictable(pin: string) {
  const steps = new Set(
    [...pin].slice(1).map((digit, index) => Number(digit) - Number(pin[index])),
  );
  return steps.size === 1 && [0, 1, -1].includes([...steps][0]);
}

export const pinSchema = z
  .string()
  .regex(new RegExp(`^\\d{${PIN_LENGTH}}$`), `El PIN debe tener ${PIN_LENGTH} números.`)
  .refine((pin) => !isPredictable(pin), 'Elige un PIN más difícil que 123456 o 111111.');
