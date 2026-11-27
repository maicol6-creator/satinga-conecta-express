/**
 * Configuración de ESLint (estándar de codificación del proyecto).
 * Reglas base: eslint:recommended + reglas propias de estilo y documentación.
 * El formato (comillas, sangría, punto y coma) lo controla Prettier.
 */
'use strict';

const js = require('@eslint/js');
const globals = require('globals');
const prettier = require('eslint-config-prettier');
const jest = require('eslint-plugin-jest');
const jsdoc = require('eslint-plugin-jsdoc');

module.exports = [
  { ignores: ['node_modules/', 'coverage/', 'database/'] },
  js.configs.recommended,
  {
    // Código del servidor (Node.js, CommonJS)
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: {
      // --- Calidad ---
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      curly: ['error', 'all'],
      'no-param-reassign': ['error', { props: false }],
      // --- Nombres: camelCase para variables y funciones ---
      camelcase: ['error', { properties: 'never' }],
      'max-lines-per-function': ['warn', { max: 70, skipComments: true, skipBlankLines: true }],
      'max-len': 'off',
    },
  },
  {
    // Documentación: toda función del código fuente lleva comentario JSDoc con @param y @returns
    files: ['src/**/*.js', 'scripts/**/*.js', 'public/js/**/*.js'],
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          require: {
            FunctionDeclaration: true,
            ArrowFunctionExpression: false,
            MethodDefinition: true,
            ClassDeclaration: true,
          },
        },
      ],
      'jsdoc/require-description': 'warn',
      'jsdoc/require-param': 'error',
      'jsdoc/require-param-description': 'warn',
      'jsdoc/require-returns': 'error',
      'jsdoc/check-param-names': 'error',
    },
  },
  {
    // Código del navegador (front-end estático)
    files: ['public/js/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser } },
  },
  {
    // Pruebas con Jest
    files: ['tests/**/*.js'],
    ...jest.configs['flat/recommended'],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
    rules: { ...jest.configs['flat/recommended'].rules, 'max-lines-per-function': 'off' },
  },
  prettier,
];
