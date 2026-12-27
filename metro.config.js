const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);
const { getTransformOptions } = config.transformer;
// Runs the code of each module the first time it is used, so the app starts with only what it shows.
config.transformer.getTransformOptions = async (...args) => {
  const options = await getTransformOptions(...args);
  return { ...options, transform: { ...options.transform, inlineRequires: true } };
};

// UniWind turns the Tailwind classes that gluestack-ui uses into native styles. Keep it outermost.
module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/shared/theme/global.css',
  dtsFile: './src/uniwind-types.d.ts',
});
