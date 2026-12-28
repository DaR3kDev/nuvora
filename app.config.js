const { createHash } = require('node:crypto');

/** The only code that the page has inside. It is accepted by its hash, and nothing else is. */
const inlineScript = 'globalThis.__EXPO_ROUTER_HYDRATE__=true;';
const hash = createHash('sha256').update(inlineScript).digest('base64');

/** Where the errors of the web go. See `sentryDsn` in `app.json`. */
const { sentryDsn } = require('./app.json').expo.extra;
const reports = sentryDsn ? ` ${new URL(sentryDsn).origin}` : '';

const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${hash}'`,
  // React Native writes the styles of each element in the page.
  "style-src 'self' 'unsafe-inline'",
  `connect-src 'self'${reports}`,
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** What browsers are told to refuse. Phones do not use it. */
const headers = {
  'Content-Security-Policy': contentPolicy,
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** Completes `app.json`. Metro runs code from text while developing, so there it has no headers. */
module.exports = ({ config }) => {
  if (process.env.NODE_ENV !== 'production') return config;
  return {
    ...config,
    plugins: config.plugins.map((plugin) =>
      Array.isArray(plugin) && plugin[0] === 'expo-router'
        ? ['expo-router', { ...plugin[1], headers }]
        : plugin,
    ),
  };
};
