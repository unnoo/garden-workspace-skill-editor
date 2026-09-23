import { History, LoaderCircle, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { WorkspacePersistenceAdapter, WorkspaceRevision, WorkspaceSnapshot } from '../core';
import { resolveWorkspaceEditorMessages } from './i18n';
import { WorkspaceEditor, type WorkspaceEditorProps } from './WorkspaceEditor';

export interface WorkspaceWorkbenchProps<TRevision extends WorkspaceRevision = WorkspaceRevision> {
  adapter: WorkspacePersistenceAdapter<TRevision>;
  initialRevisionId?: string;
  showRevisionSelector?: boolean;
  editorProps?: Omit<WorkspaceEditorProps, 'value' | 'baseline' | 'loading' | 'onChange' | 'onSave'>;
  onChange?(snapshot: WorkspaceSnapshot): void;
  onRevisionChange?(revision: TRevision | undefined): void;
  onError?(error: Error): void;
}

const emptySnapshot: WorkspaceSnapshot = { files: {} };

export function WorkspaceWorkbench<TRevision extends WorkspaceRevision = WorkspaceRevision>({
  adapter,
  initialRevisionId,
  showRevisionSelector = false,
  editorProps,
  onChange,
  onRevisionChange,
  onError,
}: WorkspaceWorkbenchProps<TRevision>) {
  const text = useMemo(
    () => resolveWorkspaceEditorMessages(editorProps?.locale, editorProps?.messages),
    [editorProps?.locale, editorProps?.messages]
  );
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(emptySnapshot);
  const [baseline, setBaseline] = useState<WorkspaceSnapshot>(emptySnapshot);
  const [revisions, setRevisions] = useState<TRevision[]>([]);
  const revisionsRef = useRef<TRevision[]>([]);
  const loadSequenceRef = useRef(0);
  const [revisionId, setRevisionId] = useState(initialRevisionId ?? '');
  const [loading, setLoading] = useState(true);
  const revisionSelectId = useId();
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const handlersRef = useRef({ onChange, onRevisionChange, onError });
  handlersRef.current = { onChange, onRevisionChange, onError };

  const reportError = useCallback((error: unknown) => {
    handlersRef.current.onError?.(error instanceof Error ? error : new Error(String(error)));
  }, []);

  const refreshRevisions = useCallback(async () => {
    try {
      const next = await adapterRef.current.listRevisions();
      revisionsRef.current = next;
      setRevisions(next);
    } catch (error) {
      reportError(error);
    }
  }, [reportError]);

  const load = useCallback(
    async (nextRevisionId?: string) => {
      const sequence = ++loadSequenceRef.current;
      try {
        setLoading(true);
        const next = await adapterRef.current.load(nextRevisionId);
        if (sequence !== loadSequenceRef.current) return;
        setSnapshot(next);
        setBaseline(next);
        const resolvedId = next.revision ?? nextRevisionId ?? '';
        setRevisionId(resolvedId);
        handlersRef.current.onChange?.(next);
        handlersRef.current.onRevisionChange?.(revisionsRef.current.find((revision) => revision.id === resolvedId));
      } catch (error) {
        if (sequence === loadSequenceRef.current) reportError(error);
      } finally {
        if (sequence === loadSequenceRef.current) setLoading(false);
      }
    },
    [reportError]
  );

  useEffect(() => {
    void load(initialRevisionId);
    return () => {
      loadSequenceRef.current += 1;
    };
  }, [initialRevisionId, load]);

  useEffect(() => {
    if (showRevisionSelector) void refreshRevisions();
  }, [refreshRevisions, showRevisionSelector]);

  return (
    <div className="workspace-editor__workbench">
      {showRevisionSelector && (
        <div className="workspace-editor__revision-bar">
          <History size={15} />
          <label htmlFor={revisionSelectId}>{text.revision}</label>
          <select
            id={revisionSelectId}
            value={revisionId}
            disabled={loading}
            onChange={(event) => void load(event.target.value || undefined)}
          >
            <option value="">{text.latest}</option>
            {revisions.map((revision) => (
              <option key={revision.id} value={revision.id}>
                {revision.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            title={text.refreshRevisions}
            aria-label={text.refreshRevisions}
            onClick={() => void refreshRevisions()}
          >
            {loading ? <LoaderCircle className="workspace-editor__spin" size={15} /> : <RefreshCw size={15} />}
          </button>
        </div>
      )}
      <WorkspaceEditor
        {...editorProps}
        value={snapshot}
        baseline={baseline}
        loading={loading}
        onChange={(next) => {
          setSnapshot(next);
          handlersRef.current.onChange?.(next);
        }}
        onSave={async (current) => {
          const options = baseline.revision ? { baseRevisionId: baseline.revision } : undefined;
          const saved = (await adapterRef.current.save(current, options)) ?? current;
          setSnapshot(saved);
          setBaseline(saved);
          setRevisionId(saved.revision ?? '');
          handlersRef.current.onChange?.(saved);
          if (showRevisionSelector) await refreshRevisions();
        }}
        onError={(error) => {
          editorProps?.onError?.(error);
          reportError(error);
        }}
      />
    </div>
  );
}
