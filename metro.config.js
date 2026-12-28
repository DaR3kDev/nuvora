const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);
const { getTransformOptions } = config.transformer;
// Runs the code of each module the first time it is used, so the app starts with only what it shows.
config.transformer.getTransformOptions = async (...args) => {
  const options = await getTransformOptions(...args);
  return { ...options, transform: { ...options.transform, inlineRequires: true } };
};

// Zod brings its messages in more than sixty languages. The app writes its own.
config.resolver.resolveRequest = (context, name, platform) =>
  /[\\/]zod[\\/]v4[\\/]/.test(context.originModulePath) && name.endsWith('/locales/index.js')
    ? { type: 'empty' }
    : context.resolveRequest(context, name, platform);

// UniWind turns the Tailwind classes that gluestack-ui uses into native styles. Keep it outermost.
module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/shared/theme/global.css',
  dtsFile: './src/uniwind-types.d.ts',
});
