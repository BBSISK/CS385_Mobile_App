// ESLint config: Expo's recommended rules + Prettier.
// Prettier formatting problems show up as ESLint errors.
// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  prettierRecommended,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'android/*', 'ios/*', 'functions/lib/*'],
  },
  {
    // The app must never import Cloud Function code: functions/ uses the secret Climatiq key,
    // and anything bundled into the app can be extracted. The app calls the function instead.
    files: ['src/**/*.{ts,tsx,js,jsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/functions/**'],
              message: 'Server-only code (secret keys). Call the Cloud Function instead.',
            },
          ],
        },
      ],
    },
  },
]);
