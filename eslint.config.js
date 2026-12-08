// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // expo-calendar and expo-notifications re-export their API in a way eslint-plugin-import can't follow;
    // TypeScript (npx tsc --noEmit) checks these names properly.
    rules: { 'import/namespace': 'off' },
  },
]);
