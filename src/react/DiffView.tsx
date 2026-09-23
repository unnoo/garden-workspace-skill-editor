import { type Change, diffLines } from 'diff';
import { FileDiff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getWorkspaceChanges, type WorkspaceFileChange, type WorkspacePath, type WorkspaceSnapshot } from '../core';
import { useWorkspaceEditorI18n } from './i18n';

interface DiffViewProps {
  snapshot: WorkspaceSnapshot;
  baseline: WorkspaceSnapshot;
  changes?: WorkspaceFileChange[];
  onOpen(path: WorkspacePath): void;
}

const changeLabel: Record<WorkspaceFileChange['type'], string> = {
  added: 'A',
  modified: 'M',
  deleted: 'D',
};

function DiffLines({ before, after }: { before: string; after: string }) {
  const lines = useMemo(() => diffLines(before, after), [after, before]);
  let oldLine = 1;
  let newLine = 1;

  return (
    <div className="workspace-editor__diff-code">
      {lines.flatMap((part: Change) => {
        const contentLines = part.value.split('\n');
        if (contentLines.at(-1) === '') contentLines.pop();
        return contentLines.map((line) => {
          const removed = part.removed === true;
          const added = part.added === true;
          const oldNumber = added ? '' : oldLine++;
          const newNumber = removed ? '' : newLine++;
          return (
            <div
              key={`${oldNumber}-${newNumber}-${line}`}
              className={`workspace-editor__diff-line${added ? ' is-added' : ''}${removed ? ' is-removed' : ''}`}
            >
              <span>{oldNumber}</span>
              <span>{newNumber}</span>
              <code>
                {added ? '+' : removed ? '-' : ' '}
                {line}
              </code>
            </div>
          );
        });
      })}
    </div>
  );
}

export function DiffView({ snapshot, baseline, changes: providedChanges, onOpen }: DiffViewProps) {
  const text = useWorkspaceEditorI18n();
  const changes = useMemo(
    () => providedChanges ?? getWorkspaceChanges(snapshot, baseline),
    [baseline, providedChanges, snapshot]
  );
  const [selectedPath, setSelectedPath] = useState<WorkspacePath | null>(changes[0]?.path ?? null);
  const selected = changes.find((change) => change.path === selectedPath) ?? changes[0];

  if (!selected) {
    return (
      <div className="workspace-editor__empty">
        <FileDiff size={32} />
        <span>{text.noChanges}</span>
      </div>
    );
  }

  const isText = selected.before?.kind === 'text' || selected.after?.kind === 'text';
  const before = selected.before?.kind === 'text' ? selected.before.content : '';
  const after = selected.after?.kind === 'text' ? selected.after.content : '';

  return (
    <div className="workspace-editor__diff">
      <aside className="workspace-editor__diff-files">
        <div className="workspace-editor__diff-heading">{text.changedFiles(changes.length)}</div>
        {changes.map((change) => (
          <button
            key={change.path}
            type="button"
            className={change.path === selected.path ? 'is-active' : undefined}
            onClick={() => setSelectedPath(change.path)}
          >
            <span className={`workspace-editor__status is-${change.type}`}>{changeLabel[change.type]}</span>
            <span title={change.path}>{change.path}</span>
          </button>
        ))}
      </aside>
      <section className="workspace-editor__diff-content">
        <header>
          <span>{selected.path}</span>
          {selected.after && (
            <button type="button" onClick={() => onOpen(selected.path)}>
              {text.openFile}
            </button>
          )}
        </header>
        {isText ? (
          <DiffLines before={before} after={after} />
        ) : (
          <div className="workspace-editor__empty">{text.binaryChanged}</div>
        )}
      </section>
    </div>
  );
}
