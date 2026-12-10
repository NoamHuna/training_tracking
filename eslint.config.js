// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules.nosync/*'],
  },
  {
    rules: {
      // Hebrew abbreviations use a double quote (ק"ג), so allow it in JSX text
      'react/no-unescaped-entities': ['error', { forbid: ['>', '}'] }],
    },
  },
]);
