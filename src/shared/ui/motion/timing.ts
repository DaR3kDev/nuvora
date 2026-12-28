import { Easing } from 'react-native-reanimated';

// Every animation of the app, so they all share the same pace. Reanimated runs them outside the
// JavaScript thread, so they stay smooth while data arrives, and skips them when the phone asks for
// reduced motion. What is there when a screen opens does not move: the screen already does.

/** Starts fast and settles gently. A curve, because browsers only understand those. */
export const easing = Easing.bezier(0.22, 1, 0.36, 1);
/** Answers to a touch. */
export const QUICK = { duration: 120, easing };
/** Something that appears or changes place. */
export const ENTER = { duration: 280, easing };
/** Something that leaves: nobody waits for it. */
export const LEAVE = { duration: 160, easing };
/** A bar that fills. */
export const FILL = { duration: 650, easing };
