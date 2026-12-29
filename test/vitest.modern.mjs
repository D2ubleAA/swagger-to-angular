import config from './vitest.config.mjs';

export default {
  test: { ...config.test, include: ['.generated/modern/ts/*.spec.ts'] }
};
