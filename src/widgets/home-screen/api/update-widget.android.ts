import { AppState } from 'react-native';

import { hasHomeWidgets } from '~/entities/home-widgets';

import type { InstalledWidget, WidgetProps } from './update-widget';

// Loaded only when the build includes them, because importing them in Expo Go fails.
const widgets = hasHomeWidgets
  ? (require('./installed-widgets') as typeof import('./installed-widgets')).installedWidgets
  : null;

type Installed = { updateSnapshot: (props: WidgetProps) => void };

/** Milliseconds between one widget and the next. */
const PAUSE = 400;

const pending = new Map<InstalledWidget, WidgetProps>();
let waiting = false;

/**
 * Android draws the widgets on the app's main thread. They wait in line, and only the last content
 * of each one is drawn, so having many on the home screen does not freeze the app.
 */
export function updateWidget(widget: InstalledWidget, props: WidgetProps) {
  if (!widgets) return;
  pending.set(widget, props);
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

function draw(widget: InstalledWidget, props: WidgetProps) {
  pending.delete(widget);
  try {
    // The topic and its content always go together: each widget receives its own.
    const installed = widgets?.[widget] as Installed | undefined;
    installed?.updateSnapshot(props);
  } catch (error) {
    // A widget that cannot be drawn must not close the app.
    console.error(error);
  }
}

// Timers stop once the app is left, and the home screen is what comes next.
AppState.addEventListener('change', (state) => {
  if (state === 'background') for (const [widget, props] of [...pending]) draw(widget, props);
});
