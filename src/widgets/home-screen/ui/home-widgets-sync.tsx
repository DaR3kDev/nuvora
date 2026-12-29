import { useEffect } from 'react';

import { hasHomeWidgets, widgetTopics } from '~/entities/home-widgets';
import { useSession } from '~/entities/session';

import { type InstalledWidget, updateWidget } from '../api/update-widget';
import { signedOut, type WidgetContent } from '../model/content';
import { useWidgetLook, type WidgetLook } from '../model/look';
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
  const look = useWidgetLook();
  return (
    <>
      <Widget name="actions" look={look} />
      {widgetTopics.map((topic) => (
        <Widget key={topic} name={topic} look={look} content={signedOut(topic)} />
      ))}
    </>
  );
}

function UserWidgets({ userId }: { userId: string }) {
  const look = useWidgetLook();
  const contents = useWidgetContents(userId);
  return (
    <>
      <Widget name="actions" look={look} />
      {widgetTopics.map((topic) => (
        <Widget key={topic} name={topic} look={look} content={contents[topic]} />
      ))}
    </>
  );
}

type WidgetProps = {
  name: InstalledWidget;
  look: WidgetLook;
  /** `null` keeps what it had. */
  content?: WidgetContent | null;
};

/** Redraws the widget only when what it shows changes. */
function Widget({ name, look, content }: WidgetProps) {
  const snapshot = content === null ? null : JSON.stringify({ ...look, ...content });
  useEffect(() => {
    if (snapshot) updateWidget(name, JSON.parse(snapshot));
  }, [name, snapshot]);
  return null;
}
