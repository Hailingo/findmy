import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

// Layer rule: shared -> ui -> features -> app. A layer may only import
// from layers to its left.
const forbid = (...layers) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: layers.map((layer) => ({
        group: [`@/${layer}`, `@/${layer}/*`],
        message: `This layer must not import from "${layer}".`,
      })),
    },
  ],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  { files: ['src/shared/**'], rules: forbid('ui', 'features', 'app') },
  { files: ['src/ui/**'], rules: forbid('features', 'app') },
  { files: ['src/features/**'], rules: forbid('app') },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

export default eslintConfig;
