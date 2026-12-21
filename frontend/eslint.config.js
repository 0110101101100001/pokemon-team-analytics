import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import { createRequire } from 'node:module';

// Regras do projeto (eslint-rules/, CommonJS): por enquanto só no-pt-pt, o português é pt-BR, nunca pt-PT.
const require = createRequire(import.meta.url);
const local = { rules: { 'no-pt-pt': require('./eslint-rules/no-pt-pt.js') } };

// Na tela, os nomes dos tipos vêm de useTypeNames: com ele o componente acompanha a troca de idioma.
const TYPE_NAMES_MESSAGE = 'Use useTypeNames() de i18n/typeLanguage.';
const typeLabelImport = (name) => ({ name, importNames: ['typeLabel', 'typeAbbreviation'], message: TYPE_NAMES_MESSAGE });

export default [
  { ignores: ['dist', 'dev-dist', 'node_modules', 'eslint-rules', 'coverage'] },
  { settings: { react: { version: '18.3' } } },
  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],
  reactHooks.configs['recommended-latest'],
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser },
    },
    plugins: { local },
    linterOptions: { reportUnusedDisableDirectives: 'warn' },
    rules: {
      'react/prop-types': 'off',
      // Avisos de dependências ficam visíveis sem travar o CI: várias listas são intencionais.
      'react-hooks/exhaustive-deps': 'warn',
      'local/no-pt-pt': 'error',
      // O ESLint 8 não acusava erro sem uso em catch; mantido assim.
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
  {
    // Configurações, scripts de build e o teste que lê os dados do disco rodam no Node (os scripts que abrem o
    // navegador também usam document e window dentro do page.evaluate).
    files: ['*.config.js', 'scripts/**/*.{js,mjs}', 'src/utils/trainers-data.test.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['scripts/contrast-audit/**'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: ['src/components/**/*.jsx', 'src/sections/**/*.jsx', 'src/App.jsx'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: ['../i18n/labels', '../../i18n/labels', './i18n/labels'].map(typeLabelImport),
      }],
    },
  },
];
