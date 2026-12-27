import { useEffect } from 'react';

import { hasHomeWidgets, type WidgetTopic } from '~/entities/home-widgets';
import { useSession } from '~/entities/session';

import { updateWidget } from '../api/update-widget';
import { signedOut, type WidgetContent } from '../model/content';
import { useWidgetContents } from '../model/use-widget-contents';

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
  useWidget('salary', signedOut('salary'));
  useWidget('expenses', signedOut('expenses'));
  useWidget('goals', signedOut('goals'));
  useWidget('favorites', signedOut('favorites'));
  return null;
}

function UserWidgets({ userId }: { userId: string }) {
  const contents = useWidgetContents(userId);
  useWidget('balance', contents.balance);
  useWidget('salary', contents.salary);
  useWidget('expenses', contents.expenses);
  useWidget('goals', contents.goals);
  useWidget('favorites', contents.favorites);
  return null;
}

/** Redraws the widget only when its content changes. `null` keeps what it had. */
function useWidget(topic: WidgetTopic, content: WidgetContent | null) {
  const snapshot = content && JSON.stringify(content);
  useEffect(() => {
    if (snapshot) updateWidget(topic, JSON.parse(snapshot));
  }, [topic, snapshot]);
}
