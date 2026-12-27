import { hasHomeWidgets, type WidgetTopic } from '~/entities/home-widgets';

import type { WidgetContent } from '../model/content';

// Loaded only when the build includes them, because importing them in Expo Go fails.
const widgets = hasHomeWidgets
  ? (require('./installed-widgets') as typeof import('./installed-widgets')).installedWidgets
  : null;

export function updateWidget(topic: WidgetTopic, content: WidgetContent) {
  widgets?.[topic].updateSnapshot(content);
}
