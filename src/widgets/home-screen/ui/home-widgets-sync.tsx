import { useEffect } from 'react';

import { hasHomeWidgets, useWidgetSettings, type WidgetTopic } from '~/entities/home-widgets';
import { usePockets } from '~/entities/pocket';
import { useSession } from '~/entities/session';
import { useSummary } from '~/entities/summary';
import { currentMonth } from '~/shared/lib';

import { updateWidget } from '../api/update-widget';
import {
  balanceContent,
  expensesContent,
  favoritesContent,
  goalsContent,
  signedOut,
  turnedOff,
  type WidgetContent,
} from '../model/content';

/**
 * Copies to the home screen what the user chose to show. It runs with the app: when it opens and
 * after every change. The widgets never wake the phone up to ask the server by themselves.
 */
export function HomeWidgetsSync() {
  const { user } = useSession();
  if (!hasHomeWidgets) return null;
  return user ? <UserWidgets userId={user.id} /> : <SignedOutWidgets />;
}

function SignedOutWidgets() {
  useWidget('balance', signedOut('balance'));
  useWidget('expenses', signedOut('expenses'));
  useWidget('goals', signedOut('goals'));
  useWidget('favorites', signedOut('favorites'));
  return null;
}

function UserWidgets({ userId }: { userId: string }) {
  const { shown, favoritePocketIds } = useWidgetSettings(userId);
  const month = currentMonth();
  const { data: summary, dataUpdatedAt: summaryTime } = useSummary(
    month,
    shown.includes('balance') || shown.includes('expenses'),
  );
  const { data: pockets, dataUpdatedAt: pocketsTime } = usePockets(
    shown.includes('goals') || shown.includes('favorites'),
  );

  /** `null` keeps what the widget had: there is nothing new without an answer from the server. */
  const contentOf = (topic: WidgetTopic, content: WidgetContent | undefined) =>
    shown.includes(topic) ? (content ?? null) : turnedOff(topic);

  useWidget('balance', contentOf('balance', summary && balanceContent(summary, summaryTime)));
  useWidget(
    'expenses',
    contentOf('expenses', summary && expensesContent(summary, month, summaryTime)),
  );
  useWidget('goals', contentOf('goals', pockets && goalsContent(pockets, pocketsTime)));
  useWidget(
    'favorites',
    contentOf('favorites', pockets && favoritesContent(pockets, favoritePocketIds, pocketsTime)),
  );
  return null;
}

/** Redraws the widget only when its content changes. */
function useWidget(topic: WidgetTopic, content: WidgetContent | null) {
  const snapshot = content && JSON.stringify(content);
  useEffect(() => {
    if (snapshot) updateWidget(topic, JSON.parse(snapshot));
  }, [topic, snapshot]);
}
