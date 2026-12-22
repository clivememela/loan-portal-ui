import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Angular TestBed setup and lazy component imports can exceed Vitest's 5s default under CPU load.
    testTimeout: 20_000,
    hookTimeout: 30_000,
    maxWorkers: 2,
  },
});
