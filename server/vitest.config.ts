import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      SESSION_SECRET: 'vitest-session-secret',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/watchlog-test-unused',
    },
  },
});
