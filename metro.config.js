const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

// UniWind turns the Tailwind classes that gluestack-ui uses into native styles. Keep it outermost.
module.exports = withUniwindConfig(getDefaultConfig(__dirname), {
  cssEntryFile: './src/shared/theme/global.css',
  dtsFile: './src/uniwind-types.d.ts',
});
