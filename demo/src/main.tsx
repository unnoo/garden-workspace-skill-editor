import { Moon, Sun } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createWorkspaceSnapshot,
  WorkspaceEditor,
  type WorkspaceEditorLocale,
  type WorkspaceEditorTheme,
  type WorkspaceSnapshot,
} from '../../src';
import '../../src/style.css';

const wait = (milliseconds: number) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

const initialSnapshot = createWorkspaceSnapshot({
  '/README.md': {
    kind: 'text',
    language: 'markdown',
    content: '# Workspace Editor\n\nEdit files, inspect changes, validate, preview, and save.',
  },
  '/index.html': {
    kind: 'text',
    language: 'html',
    content:
      '<!doctype html>\n<html>\n<head><style>body{font:16px system-ui;padding:32px;color:#20242b}button{padding:8px 12px}</style></head>\n<body>\n<h1>Live HTML preview</h1>\n<p>Edit this file and watch the preview update.</p>\n<button>Example action</button>\n</body>\n</html>\n',
  },
  '/package.json': {
    kind: 'text',
    language: 'json',
    content: '{\n  "name": "workspace-example",\n  "private": true\n}\n',
  },
  '/src': { kind: 'folder' },
  '/src/app.ts': {
    kind: 'text',
    language: 'typescript',
    content: "export const greeting = 'Hello workspace';\n",
  },
  '/src/config.ts': {
    kind: 'text',
    language: 'typescript',
    content: 'export const config = {\n  preview: true,\n  autosave: false,\n};\n',
  },
  '/src/styles.css': {
    kind: 'text',
    language: 'css',
    content: ':root {\n  color-scheme: light;\n}\n',
  },
  '/src/utils.ts': {
    kind: 'text',
    language: 'typescript',
    content: 'export const identity = <T>(value: T) => value;\n',
  },
  '/docs': { kind: 'folder' },
  '/docs/architecture.md': {
    kind: 'text',
    language: 'markdown',
    content: '# Architecture\n\nCore, React UI, codecs, and host adapters stay independent.',
  },
  '/docs/contributing.md': {
    kind: 'text',
    language: 'markdown',
    content: '# Contributing\n\nKeep the package host-agnostic.',
  },
});

export function Demo() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(initialSnapshot);
  const [baseline, setBaseline] = useState<WorkspaceSnapshot>(initialSnapshot);
  const [locale, setLocale] = useState<WorkspaceEditorLocale>('zh-CN');
  const [message, setMessage] = useState('就绪');
  const [readOnly, setReadOnly] = useState(false);
  const [theme, setTheme] = useState<WorkspaceEditorTheme>('light');

  useEffect(() => {
    document.body.style.background = theme === 'dark' ? '#17181b' : '#f6f7f9';
  }, [theme]);

  return (
    <div
      style={{
        maxWidth: 1440,
        minHeight: '100vh',
        margin: '0 auto',
        padding: '20px',
        color: theme === 'dark' ? '#e7e9ed' : '#20242b',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 16,
          marginBottom: 12,
          fontFamily: 'system-ui',
        }}
      >
        <h1 style={{ font: '600 21px/30px system-ui', margin: 0, letterSpacing: 0 }}>
          {locale === 'zh-CN' ? '工作区编辑器' : 'Workspace Editor'}
        </h1>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: 4,
            border: `1px solid ${theme === 'dark' ? '#3b4048' : '#e1e4e8'}`,
            borderRadius: 6,
            background: theme === 'dark' ? '#25272b' : '#fff',
          }}
        >
          <span style={{ padding: '0 6px', color: '#69717d', fontSize: 13 }}>{message}</span>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '0 6px',
              color: '#69717d',
              fontSize: 13,
              whiteSpace: 'nowrap',
            }}
          >
            <input type="checkbox" checked={readOnly} onChange={(event) => setReadOnly(event.currentTarget.checked)} />
            {locale === 'zh-CN' ? '只读' : 'Read only'}
          </label>
          <button
            type="button"
            aria-label={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
            title={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
            onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
            style={{
              display: 'inline-flex',
              width: 30,
              height: 30,
              alignItems: 'center',
              justifyContent: 'center',
              border: 0,
              borderRadius: 4,
              background: 'transparent',
              color: theme === 'dark' ? '#c1c8d2' : '#69717d',
              cursor: 'pointer',
            }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <select
            aria-label={locale === 'zh-CN' ? '界面语言' : 'Interface language'}
            value={locale}
            onChange={(event) => {
              const nextLocale = event.currentTarget.value as WorkspaceEditorLocale;
              setLocale(nextLocale);
              setMessage(nextLocale === 'zh-CN' ? '就绪' : 'Ready');
            }}
            style={{
              height: 32,
              padding: '0 28px 0 10px',
              border: `1px solid ${theme === 'dark' ? '#3b4048' : '#e1e4e8'}`,
              borderRadius: 5,
              background: theme === 'dark' ? '#1e1f22' : '#fff',
              color: theme === 'dark' ? '#e7e9ed' : '#20242b',
              cursor: 'pointer',
            }}
          >
            <option value="zh-CN">中文</option>
            <option value="en-US">English</option>
          </select>
        </div>
      </div>
      <WorkspaceEditor
        value={snapshot}
        baseline={baseline}
        readOnly={readOnly}
        theme={theme}
        title={locale === 'zh-CN' ? '示例工作区' : 'Example workspace'}
        locale={locale}
        height="calc(100vh - 82px)"
        fileName="workspace-editor-example.zip"
        defaultActivePath="/index.html"
        defaultShowPreview
        stateStorageKey="workspace-editor-demo-ui-v4"
        onChange={setSnapshot}
        onError={(error) => setMessage(error.message)}
        onSave={async (current) => {
          await wait(500);
          setBaseline(current);
          setMessage(locale === 'zh-CN' ? '已保存' : 'Saved');
        }}
        validators={[
          {
            id: 'package-name',
            validate(current) {
              const file = current.files['/package.json'];
              if (file?.kind !== 'text' || !file.content.includes('"name"')) {
                return [
                  {
                    path: '/package.json',
                    severity: 'error',
                    code: 'package-name',
                    message:
                      locale === 'zh-CN' ? 'package.json 必须声明包名' : 'package.json must declare a package name',
                  },
                ];
              }
              const app = current.files['/src/app.ts'];
              return app?.kind === 'text' && app.content.length < 20
                ? [
                    {
                      path: '/src/app.ts',
                      severity: 'warning',
                      code: 'short-module',
                      message:
                        locale === 'zh-CN' ? '应用模块内容过少' : 'The application module has very little content',
                    },
                  ]
                : [];
            },
          },
        ]}
        commands={[
          {
            id: 'inspect',
            label: locale === 'zh-CN' ? '检查' : 'Inspect',
            run: ({ snapshot: current }) => {
              const count = Object.keys(current.files).length;
              setMessage(locale === 'zh-CN' ? `工作区包含 ${count} 项` : `${count} entries in snapshot`);
            },
          },
        ]}
      />
    </div>
  );
}

const rootElement = document.createElement('div');
rootElement.id = 'root';
document.body.appendChild(rootElement);
document.body.style.margin = '0';
document.body.style.background = '#f6f7f9';

createRoot(rootElement).render(
  <StrictMode>
    <Demo />
  </StrictMode>
);
