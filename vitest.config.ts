import { defineConfig } from 'vitest/config'

// Sans le greffon `devApi` de vite.config.ts : il chargerait `.env.local`, donc la vraie base.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    setupFiles: ['tests/support/setup.ts'],
    coverage: { include: ['api/**/*.ts', 'src/**/*.{ts,tsx}'], reporter: ['text', 'json-summary'] },
    testTimeout: 15_000,
    env: {
      // Jamais contactée : tests/support/setup.ts remplace `pg` et l'espace Blob.
      DATABASE_URL: 'postgres://tests.invalid/tests',
      BLOB_STORE_ID: 'tests',
      ADMIN_PASSWORD: 'mot-de-passe-des-tests',
      BCLP_STORE_ID: '',
      BCP_LOCAL_STORAGE: '',
      VERCEL: '',
      VERCEL_ENV: '',
    },
  },
})
