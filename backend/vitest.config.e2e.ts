import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      AUTH_JWT_SECRET: 'easygenerator-e2e-only-signing-secret',
      AUTH_TRUSTED_ORIGIN: 'https://easygenerator.test, http://127.0.0.1:5173',
    },
  },
});
