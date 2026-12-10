module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  settings: { react: { version: '18.3' } },
  plugins: ['react', 'react-hooks'],
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
  ],
  ignorePatterns: ['dist', 'node_modules', 'eslint-rules'],
  rules: {
    'react/prop-types': 'off',
    // Avisos de dependências ficam visíveis sem travar o CI: várias listas são intencionais.
    'react-hooks/exhaustive-deps': 'warn',
    // Regra local (eslint-rules/no-pt-pt.js, carregada pelo --rulesdir do npm run lint): pt-BR, nunca pt-PT.
    'no-pt-pt': 'error',
  },
  overrides: [
    {
      files: ['*.config.js', '.eslintrc.cjs'],
      env: { node: true, browser: false },
    },
    {
      // Na tela, os nomes dos tipos vêm de useTypeNames: com ele o componente acompanha a troca de idioma.
      files: ['src/components/**/*.jsx', 'src/sections/**/*.jsx', 'src/App.jsx'],
      rules: {
        'no-restricted-imports': ['error', {
          paths: [{
            name: '../i18n/labels',
            importNames: ['typeLabel', 'typeAbbreviation'],
            message: 'Use useTypeNames() de i18n/typeLanguage.',
          }, {
            name: '../../i18n/labels',
            importNames: ['typeLabel', 'typeAbbreviation'],
            message: 'Use useTypeNames() de i18n/typeLanguage.',
          }, {
            name: './i18n/labels',
            importNames: ['typeLabel', 'typeAbbreviation'],
            message: 'Use useTypeNames() de i18n/typeLanguage.',
          }],
        }],
      },
    },
  ],
};
