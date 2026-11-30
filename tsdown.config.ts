import type { UserConfig } from 'tsdown';
import { defineConfig } from 'tsdown';

const common = {
  clean: false,
  deps: { alwaysBundle: [/.*/], neverBundle: ['orca', /^orca\//] },
  fixedExtension: false,
  format: 'esm',
  target: 'es2022',
} satisfies UserConfig;

export default defineConfig([
  {
    ...common,
    entry: { panel: 'src/panel/panel-page.tsx' },
    name: 'panel',
    outDir: 'dist',
    platform: 'browser',
  },
  {
    ...common,
    entry: { worker: 'src/worker/worker-main.ts' },
    name: 'worker',
    outDir: 'dist',
    platform: 'node',
  },
  {
    ...common,
    clean: true,
    entry: ['tests/**/*.spec.{ts,tsx}'],
    name: 'tests',
    outDir: 'compiled-tests',
    outputOptions: {
      chunkFileNames: 'chunks/[name]-[hash].js',
      entryFileNames: (chunk) => `tests/${chunk.name.replace(/\.spec$/, '.test')}.js`,
    },
    platform: 'node',
  },
]);
