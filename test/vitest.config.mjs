export default {
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./test/setup.mjs'],
    include: ['.generated/integration/*.spec.ts'],
    maxWorkers: 2
  }
};
