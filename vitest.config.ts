import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // La lecture de tout le contenu peut prendre plusieurs secondes sur une petite machine.
    testTimeout: 20_000,
  },
});
