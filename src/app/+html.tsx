import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

// Only for browsers. The colors are those of the theme, from `global.css`.
const css = `
* { scrollbar-width: thin; scrollbar-color: var(--color-border) transparent; }
:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
[role=tab]:focus-visible { outline-offset: -2px; }
@media (prefers-reduced-motion: no-preference) {
  button, [role=button], [role=tab], [role=radio] {
    transition: background-color 120ms ease-out, opacity 120ms ease-out;
  }
}
`;

/**
 * The document around the page. The same as Expo Router's, but in Spanish: browsers offered to
 * translate it, and screen readers read it as English.
 */
export default function Html({ children }: { children: ReactNode }) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        {/* What an iPhone needs to keep Nuvora on its home screen like an app. */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="apple-mobile-web-app-title" content="Nuvora" />
        <ScrollViewStyleReset />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a text of ours, without any data. */}
        <style dangerouslySetInnerHTML={{ __html: css }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
