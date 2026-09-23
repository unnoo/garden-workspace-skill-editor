import type { WorkspaceFormatter, WorkspacePath } from '../core';

type ParserName = 'babel' | 'css' | 'html' | 'json-stringify' | 'typescript';

const parserForPath = (path: WorkspacePath): ParserName | undefined => {
  const extension = path.split('.').pop()?.toLowerCase();
  if (extension === 'html' || extension === 'htm') return 'html';
  if (extension === 'css' || extension === 'scss' || extension === 'less') return 'css';
  if (extension === 'json') return 'json-stringify';
  if (extension === 'ts' || extension === 'tsx') return 'typescript';
  if (extension === 'js' || extension === 'jsx' || extension === 'mjs' || extension === 'cjs') return 'babel';
  return undefined;
};

const pluginsForParser = async (parser: ParserName) => {
  if (parser === 'html') return [await import('prettier/plugins/html')];
  if (parser === 'css') return [await import('prettier/plugins/postcss')];
  if (parser === 'typescript') {
    return Promise.all([import('prettier/plugins/typescript'), import('prettier/plugins/estree')]);
  }
  return Promise.all([import('prettier/plugins/babel'), import('prettier/plugins/estree')]);
};

export const prettierWorkspaceFormatter: WorkspaceFormatter = {
  id: 'prettier',
  supports(path) {
    return parserForPath(path) !== undefined;
  },
  async format(path, file) {
    const parser = parserForPath(path);
    if (!parser) return file.content;
    const [{ format }, plugins] = await Promise.all([import('prettier/standalone'), pluginsForParser(parser)]);
    return format(file.content, {
      parser,
      plugins,
      printWidth: 100,
      singleQuote: true,
      trailingComma: 'es5',
    });
  },
};
