/** What each account keeps is one of these names: a drawing can change, but its name stays. */
export const avatarGroups = {
  animals: ['rabbit', 'deer', 'cat', 'dog', 'fox', 'bear', 'owl', 'frog', 'penguin'],
  places: ['mountain', 'sunset', 'beach', 'night', 'forest'],
  things: [
    'plant',
    'rocket',
    'bike',
    'ball',
    'music',
    'coffee',
    'star',
    'camera',
    'book',
    'balloon',
  ],
} as const;
export const avatarSymbols = [
  ...avatarGroups.animals,
  ...avatarGroups.places,
  ...avatarGroups.things,
] as const;
export type AvatarSymbol = (typeof avatarSymbols)[number];

const PREFIX = 'symbol:';

/** The account keeps the drawing in its image, so it is the same on every device. */
export const toImage = (symbol: AvatarSymbol | null) => symbol && `${PREFIX}${symbol}`;

/** `null` for the initial of the name. */
export function toSymbol(image: string | null | undefined): AvatarSymbol | null {
  return avatarSymbols.find((symbol) => image === `${PREFIX}${symbol}`) ?? null;
}
