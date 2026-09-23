import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

export default defineConfig({
  source: {
    entry: {
      index: './demo/src/main.tsx',
    },
  },
  html: {
    title: 'Workspace Editor',
  },
  output: {
    distPath: {
      root: 'demo-dist',
    },
  },
  server: {
    host: '0.0.0.0',
    port: 4173,
  },
  plugins: [pluginReact()],
});
