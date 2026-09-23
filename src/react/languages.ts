import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { python } from '@codemirror/lang-python';
import { yaml } from '@codemirror/lang-yaml';
import type { Extension } from '@codemirror/state';

export const languageExtensionForPath = (path: string, language?: string): Extension[] => {
  const normalizedLanguage = language?.toLowerCase();
  if (normalizedLanguage === 'markdown' || /\.(md|markdown)$/i.test(path)) return [markdown()];
  if (normalizedLanguage === 'json' || /\.json$/i.test(path)) return [json()];
  if (normalizedLanguage === 'yaml' || /\.(yaml|yml)$/i.test(path)) return [yaml()];
  if (normalizedLanguage === 'css' || /\.css$/i.test(path)) return [css()];
  if (normalizedLanguage === 'html' || /\.html?$/i.test(path)) return [html()];
  if (normalizedLanguage === 'python' || /\.py$/i.test(path)) return [python()];
  if (normalizedLanguage === 'typescript' || /\.(ts|tsx)$/i.test(path)) {
    return [javascript({ jsx: /\.tsx$/i.test(path), typescript: true })];
  }
  if (normalizedLanguage === 'javascript' || /\.(js|jsx)$/i.test(path)) {
    return [javascript({ jsx: /\.jsx$/i.test(path) })];
  }
  return [];
};
