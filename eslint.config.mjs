// Reglas para todos los juegos. Isla Mansa tiene las suyas junto a su código.
const reglas = {
  'no-unused-vars': 'error',
  'no-unreachable': 'error',
  'no-dupe-keys': 'error',
  'no-redeclare': 'error',
  'no-empty': 'error',
  'no-var': 'error',
  'prefer-const': 'error',
  'one-var': ['error', { initialized: 'never' }],
  eqeqeq: ['error', 'always', { null: 'ignore' }],
};

export default [
  { ignores: ['**/*.min.js', 'isla-mansa/'] },
  { files: ['**/*.{js,mjs}'], languageOptions: { ecmaVersion: 2024, sourceType: 'module' }, rules: reglas },
  // los archivos de Última Luz comparten variables: lo que uno declara lo usan los demás
  {
    files: ['src/*.js'],
    languageOptions: { sourceType: 'script' },
    rules: { 'no-unused-vars': ['error', { vars: 'local' }], 'prefer-const': 'off' },
  },
];
