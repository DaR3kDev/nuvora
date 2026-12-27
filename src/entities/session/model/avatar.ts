export const avatarSymbols = [
  'cat',
  'dog',
  'plant',
  'mountain',
  'rocket',
  'bike',
  'ball',
  'music',
  'coffee',
  'star',
] as const;
export type AvatarSymbol = (typeof avatarSymbols)[number];

const PREFIX = 'symbol:';

/** The account keeps the drawing in its image, so it is the same on every device. */
export const toImage = (symbol: AvatarSymbol | null) => symbol && `${PREFIX}${symbol}`;

/** `null` for the initial of the name. */
export function toSymbol(image: string | null | undefined): AvatarSymbol | null {
  return avatarSymbols.find((symbol) => image === `${PREFIX}${symbol}`) ?? null;
}
