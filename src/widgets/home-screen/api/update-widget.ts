import type { WidgetTopic } from '~/entities/home-widgets';

import type { WidgetContent } from '../model/content';
import type { WidgetLook } from '../model/look';

/** The one with the shortcuts has no data, only the color. */
export type InstalledWidget = WidgetTopic | 'actions';
export type WidgetProps = WidgetLook & Partial<WidgetContent>;

/** Only Android has widgets. See `update-widget.android.ts`. */
export function updateWidget(_widget: InstalledWidget, _props: WidgetProps) {}
