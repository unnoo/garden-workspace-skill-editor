import { pluginReact } from '@rsbuild/plugin-react';
import { defineConfig } from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      index: './src/index.ts',
      'core/index': './src/core/index.ts',
      'react/index': './src/react/index.ts',
      'codecs/index': './src/codecs/index.ts',
      'formatters/index': './src/formatters/index.ts',
    },
    tsconfigPath: './tsconfig.build.json',
  },
  lib: [
    {
      format: 'esm',
      dts: true,
    },
    {
      format: 'cjs',
    },
  ],
  output: {
    target: 'web',
    externals: {
      react: 'react',
      'react-dom': 'react-dom',
      'react/jsx-runtime': 'react/jsx-runtime',
    },
    minify: false,
  },
  plugins: [pluginReact()],
});
