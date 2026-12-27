import { type Href, router } from 'expo-router';

/** Closes a form. Falls back to `href` when the form was opened directly by URL. */
export function useClose(href: Href) {
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace(href);
  };
}
