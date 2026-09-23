import JSZip from 'jszip';
import { normalizeWorkspacePath, type WorkspaceCodec, type WorkspaceFile, type WorkspaceFiles } from '../core';

const ignoredEntries = ['__MACOSX', '.DS_Store'];
const textDecoder = new TextDecoder('utf-8', { fatal: true });

const decodeText = (content: Uint8Array): string | undefined => {
  if (content.includes(0)) return undefined;
  try {
    return textDecoder.decode(content);
  } catch {
    return undefined;
  }
};

const languageFromPath = (path: string): string | undefined => {
  const extension = path.split('.').pop()?.toLowerCase();
  const languages: Record<string, string> = {
    css: 'css',
    htm: 'html',
    html: 'html',
    js: 'javascript',
    json: 'json',
    jsx: 'javascript',
    md: 'markdown',
    markdown: 'markdown',
    py: 'python',
    ts: 'typescript',
    tsx: 'typescript',
    yaml: 'yaml',
    yml: 'yaml',
  };
  return extension ? languages[extension] : undefined;
};

const shouldIgnore = (path: string) => ignoredEntries.some((entry) => path.includes(entry));

export const zipWorkspaceCodec: WorkspaceCodec<Blob | ArrayBuffer | Uint8Array, Blob> = {
  id: 'zip',
  async decode(input) {
    const archive = await JSZip.loadAsync(input);
    const files: WorkspaceFiles = {};

    await Promise.all(
      Object.values(archive.files)
        .filter((entry) => !shouldIgnore(entry.name))
        .map(async (entry) => {
          const path = normalizeWorkspacePath(entry.name);
          if (entry.dir) {
            files[path] = { kind: 'folder' };
            return;
          }
          const bytes = await entry.async('uint8array');
          const text = decodeText(bytes);
          const language = languageFromPath(path);
          const file: WorkspaceFile =
            text === undefined
              ? { kind: 'binary', content: bytes }
              : {
                  kind: 'text',
                  content: text,
                  ...(language ? { language } : {}),
                };
          files[path] = file;
        })
    );

    return { files };
  },
  async encode(snapshot) {
    const archive = new JSZip();
    Object.entries(snapshot.files).forEach(([path, file]) => {
      if (file.kind === 'folder') archive.folder(path.slice(1));
      else archive.file(path.slice(1), file.content);
    });
    return archive.generateAsync({
      type: 'blob',
      mimeType: 'application/zip',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
  },
};
