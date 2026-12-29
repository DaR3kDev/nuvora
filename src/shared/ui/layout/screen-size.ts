import { Platform, useWindowDimensions } from 'react-native';

/** From here on it is a tablet or more. A phone on its side is as wide, but shorter. */
const ROOMY_FROM = { width: 720, height: 480 };
/** On a computer, from this width on, the sections of the app are at the side. */
const SIDE_FROM = 1200;
const COLUMNS_FROM = 880;
const CARDS_FROM = 680;
/** The most that a screen with cards or columns takes: on a tablet, and on a computer. */
const TABLET_WIDTH = 720;
const WIDE_WIDTH = 1120;

/** With the gap around the island they are in. */
export const SideWidth = 264;

/** `below` is the gap to the end of the screen, besides the inset of the system. */
const islands = {
  phone: { height: 64, below: 12, maxWidth: 480 },
  tablet: { height: 76, below: 20, maxWidth: 620 },
};

/** What fits in the window, for the screens to use the room there is. */
export function useScreenSize() {
  const window = useWindowDimensions();
  const roomy = window.width >= ROOMY_FROM.width && window.height >= ROOMY_FROM.height;
  // The app of a tablet has them where the one of a phone does, however wide it is.
  const beside = Platform.OS === 'web' && roomy && window.width >= SIDE_FROM;
  /** What is left for the screen, next to the sections. */
  const width = window.width - (beside ? SideWidth : 0);
  return {
    /** A tablet or more. */
    roomy,
    /** The sections are at the side, instead of over the end of the screen. */
    beside,
    /** The island with the sections, over the end of the screen. */
    island: roomy ? islands.tablet : islands.phone,
    width,
    /** There is room for two parts of a screen next to each other. */
    columns: width >= COLUMNS_FROM,
    wideWidth: width >= COLUMNS_FROM ? WIDE_WIDTH : TABLET_WIDTH,
    /** There is room for two cards next to each other. */
    pairs: width >= CARDS_FROM,
  };
}
