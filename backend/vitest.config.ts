import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        'src/index.ts',
        'src/seed.ts',
        'src/config/db.ts',
        'src/**/*.d.ts',
        'src/app.ts',
      ],
    },
  },
});