import { AlertTriangle, CheckCircle2, CircleAlert, X } from 'lucide-react';
import type { ValidationIssue, WorkspacePath } from '../core';
import { useWorkspaceEditorI18n } from './i18n';

interface ValidationPanelProps {
  issues: ValidationIssue[];
  running: boolean;
  onClose(): void;
  onOpen(path: WorkspacePath): void;
}

export function ValidationPanel({ issues, running, onClose, onOpen }: ValidationPanelProps) {
  const text = useWorkspaceEditorI18n();
  return (
    <section className="workspace-editor__validation" aria-label={text.validationResults}>
      <header>
        <strong>{text.problemsTitle}</strong>
        <span>{running ? text.checking : text.issueCount(issues.length)}</span>
        <button type="button" title={text.closeProblems} aria-label={text.closeProblems} onClick={onClose}>
          <X size={15} />
        </button>
      </header>
      <div className="workspace-editor__validation-list">
        {!running && issues.length === 0 ? (
          <div className="workspace-editor__validation-empty">
            <CheckCircle2 size={17} /> {text.noProblems}
          </div>
        ) : (
          issues.map((issue, index) => (
            <button
              type="button"
              key={`${issue.path ?? 'workspace'}-${issue.code ?? index}-${issue.message}`}
              className={`workspace-editor__validation-item is-${issue.severity}`}
              disabled={!issue.path}
              onClick={() => issue.path && onOpen(issue.path)}
            >
              {issue.severity === 'error' ? <CircleAlert size={15} /> : <AlertTriangle size={15} />}
              <span>{issue.message}</span>
              {issue.path && <code>{issue.path}</code>}
              {issue.code && <small>{issue.code}</small>}
            </button>
          ))
        )}
      </div>
    </section>
  );
}
