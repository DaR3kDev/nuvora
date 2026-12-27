import type { WidgetTopic } from '~/entities/home-widgets';

import type { WidgetContent } from '../model/content';

/** Only Android has widgets. See `update-widget.android.ts`. */
export function updateWidget(_topic: WidgetTopic, _content: WidgetContent) {}
