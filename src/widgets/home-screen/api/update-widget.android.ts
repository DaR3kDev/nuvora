import { AppState } from 'react-native';

import { hasHomeWidgets, type WidgetTopic } from '~/entities/home-widgets';

import type { WidgetContent } from '../model/content';

// Loaded only when the build includes them, because importing them in Expo Go fails.
const widgets = hasHomeWidgets
  ? (require('./installed-widgets') as typeof import('./installed-widgets')).installedWidgets
  : null;

/** Milliseconds between one widget and the next. */
const PAUSE = 400;

const pending = new Map<WidgetTopic, WidgetContent>();
let waiting = false;

/**
 * Android draws the widgets on the app's main thread. They wait in line, and only the last content
 * of each one is drawn, so having many on the home screen does not freeze the app.
 */
export function updateWidget(topic: WidgetTopic, content: WidgetContent) {
  if (!widgets) return;
  pending.set(topic, content);
  wait();
}

function wait() {
  if (waiting) return;
  waiting = true;
  setTimeout(drawNext, PAUSE);
}

function drawNext() {
  waiting = false;
  const [next] = pending;
  if (next) draw(...next);
  if (pending.size > 0) wait();
}

function draw(topic: WidgetTopic, content: WidgetContent) {
  pending.delete(topic);
  try {
    widgets?.[topic].updateSnapshot(content);
  } catch (error) {
    // A widget that cannot be drawn must not close the app.
    console.error(error);
  }
}

// Timers stop once the app is left, and the home screen is what comes next.
AppState.addEventListener('change', (state) => {
  if (state === 'background') for (const [topic, content] of [...pending]) draw(topic, content);
});
