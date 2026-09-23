import { FileQuestion } from 'lucide-react';
import type { ComponentType, ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import type { TextWorkspaceFile, WorkspaceFile, WorkspacePath, WorkspaceSnapshot } from '../core';
import { useWorkspaceEditorI18n } from './i18n';

export interface WorkspacePreviewProps {
  snapshot: WorkspaceSnapshot;
  activePath: WorkspacePath | null;
  file: WorkspaceFile | undefined;
}

export type WorkspacePreviewRenderer = ComponentType<WorkspacePreviewProps>;

const headingTags = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;

const isMarkdownFile = (path: WorkspacePath, file: TextWorkspaceFile) =>
  file.language?.toLowerCase() === 'markdown' || /\.(md|markdown)$/i.test(path);

const normalizeLinkHref = (href: string) => {
  const trimmed = href.trim();
  if (/^(https?:|mailto:)/i.test(trimmed) || /^(#|\/(?!\/)|\.{1,2}\/)/.test(trimmed)) return trimmed;
  return undefined;
};

const renderInlineMarkdown = (value: string, keyPrefix: string): ReactNode[] => {
  const nodes: ReactNode[] = [];
  const inlinePattern = /(`([^`]+)`)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|(\*\*|__)(.+?)\5|(\*|_)([^*_]+?)\7/g;
  let index = 0;

  for (const match of value.matchAll(inlinePattern)) {
    if (match.index === undefined) continue;
    if (match.index > index) nodes.push(value.slice(index, match.index));

    const key = `${keyPrefix}-${match.index}`;
    if (match[2] !== undefined) {
      nodes.push(<code key={key}>{match[2]}</code>);
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const href = normalizeLinkHref(match[4]);
      nodes.push(
        href ? (
          <a key={key} href={href} {...(/^https?:\/\//i.test(href) ? { target: '_blank', rel: 'noreferrer' } : {})}>
            {renderInlineMarkdown(match[3], key)}
          </a>
        ) : (
          <span key={key}>{renderInlineMarkdown(match[3], key)}</span>
        )
      );
    } else if (match[6] !== undefined) {
      nodes.push(<strong key={key}>{renderInlineMarkdown(match[6], key)}</strong>);
    } else if (match[8] !== undefined) {
      nodes.push(<em key={key}>{renderInlineMarkdown(match[8], key)}</em>);
    }

    index = match.index + match[0].length;
  }

  if (index < value.length) nodes.push(value.slice(index));
  return nodes;
};

const isMarkdownBlockStart = (line: string) => {
  const trimmed = line.trim();
  return (
    trimmed.startsWith('```') ||
    /^(#{1,6})\s+/.test(trimmed) ||
    /^>\s?/.test(trimmed) ||
    /^([-*+])\s+/.test(trimmed) ||
    /^\d+[.)]\s+/.test(trimmed) ||
    /^([-*_])\1\1+$/.test(trimmed)
  );
};

const renderMarkdownBlocks = (source: string): ReactNode[] => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }

    const fence = /^```([\w-]+)?\s*$/.exec(trimmed);
    if (fence) {
      const language = fence[1];
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index]?.trim().startsWith('```')) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre key={`code-${index}`}>
          <code className={language ? `language-${language}` : undefined}>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (heading) {
      const Heading = headingTags[(heading[1]?.length ?? 1) - 1] ?? 'h6';
      blocks.push(
        <Heading key={`heading-${index}`}>{renderInlineMarkdown(heading[2] ?? '', `heading-${index}`)}</Heading>
      );
      index += 1;
      continue;
    }

    if (/^([-*_])\1\1+$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${index}`} />);
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index]?.trim() ?? '')) {
        quoteLines.push((lines[index] ?? '').trim().replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push(<blockquote key={`quote-${index}`}>{renderMarkdownBlocks(quoteLines.join('\n'))}</blockquote>);
      continue;
    }

    const unordered = /^([-*+])\s+(.+)$/.exec(trimmed);
    const ordered = /^(\d+)[.)]\s+(.+)$/.exec(trimmed);
    if (unordered || ordered) {
      const items: ReactNode[] = [];
      const List = ordered ? 'ol' : 'ul';
      while (index < lines.length) {
        const item = (
          ordered
            ? /^\d+[.)]\s+(.+)$/.exec(lines[index]?.trim() ?? '')
            : /^[-*+]\s+(.+)$/.exec(lines[index]?.trim() ?? '')
        )?.[1];
        if (item === undefined) break;
        items.push(<li key={`item-${index}`}>{renderInlineMarkdown(item, `item-${index}`)}</li>);
        index += 1;
      }
      blocks.push(<List key={`list-${index}`}>{items}</List>);
      continue;
    }

    const paragraphLines = [trimmed];
    index += 1;
    while (index < lines.length && lines[index]?.trim() && !isMarkdownBlockStart(lines[index] ?? '')) {
      paragraphLines.push(lines[index]?.trim() ?? '');
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`}>{renderInlineMarkdown(paragraphLines.join(' '), `paragraph-${index}`)}</p>
    );
  }

  return blocks;
};

function MarkdownPreview({ content }: { content: string }) {
  return <div className="workspace-editor__preview-markdown">{renderMarkdownBlocks(content)}</div>;
}

function BinaryPreview({ file }: { file: Extract<WorkspaceFile, { kind: 'binary' }> }) {
  const text = useWorkspaceEditorI18n();
  const source = useMemo(() => {
    const buffer = file.content.buffer.slice(
      file.content.byteOffset,
      file.content.byteOffset + file.content.byteLength
    ) as ArrayBuffer;
    return URL.createObjectURL(new Blob([buffer], { type: file.mediaType ?? 'application/octet-stream' }));
  }, [file.content, file.mediaType]);

  useEffect(() => () => URL.revokeObjectURL(source), [source]);

  if (file.mediaType?.startsWith('image/')) {
    return <img className="workspace-editor__preview-image" src={source} alt={text.workspacePreview} />;
  }

  return (
    <div className="workspace-editor__empty">
      <strong>{text.previewUnavailable}</strong>
      <span>{text.binarySize(file.content.byteLength)}</span>
    </div>
  );
}

export const defaultWorkspacePreview: WorkspacePreviewRenderer = ({ activePath, file }) => {
  const text = useWorkspaceEditorI18n();
  if (!activePath || !file || file.kind === 'folder') {
    return (
      <div className="workspace-editor__empty">
        <FileQuestion size={30} />
        <span>{text.selectPreviewFile}</span>
      </div>
    );
  }

  if (file.kind === 'binary') return <BinaryPreview file={file} />;

  if (isMarkdownFile(activePath, file)) return <MarkdownPreview content={file.content} />;

  if (activePath.toLowerCase().endsWith('.html')) {
    return (
      <iframe
        className="workspace-editor__preview-frame"
        title={text.previewFile(activePath)}
        sandbox="allow-forms allow-modals allow-scripts"
        srcDoc={file.content}
      />
    );
  }

  return <pre className="workspace-editor__preview-text">{file.content}</pre>;
};

export function WorkspacePreview(props: WorkspacePreviewProps & { renderer?: WorkspacePreviewRenderer }) {
  const Renderer = props.renderer ?? defaultWorkspacePreview;
  return <Renderer snapshot={props.snapshot} activePath={props.activePath} file={props.file} />;
}
