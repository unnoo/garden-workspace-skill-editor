import { useEffect, useId, useRef, useState } from 'react';
import { useWorkspaceEditorI18n } from './i18n';

export interface WorkspaceDialogState {
  title: string;
  label: string;
  initialValue?: string;
  confirmLabel?: string;
  onConfirm(value: string): void;
}

interface WorkspaceDialogProps {
  state: WorkspaceDialogState | null;
  onClose(): void;
}

export function WorkspaceDialog({ state, onClose }: WorkspaceDialogProps) {
  const text = useWorkspaceEditorI18n();
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  useEffect(() => {
    setValue(state?.initialValue ?? '');
    if (state) requestAnimationFrame(() => inputRef.current?.select());
  }, [state]);

  if (!state) return null;

  const submit = () => {
    const nextValue = value.trim();
    if (!nextValue) return;
    state.onConfirm(nextValue);
    onClose();
  };

  return (
    <div className="workspace-editor__dialog-backdrop">
      <div className="workspace-editor__dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>{state.title}</h2>
        <label>
          <span>{state.label}</span>
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit();
              if (event.key === 'Escape') onClose();
            }}
          />
        </label>
        <footer>
          <button type="button" onClick={onClose}>
            {text.cancel}
          </button>
          <button type="button" className="is-primary" disabled={!value.trim()} onClick={submit}>
            {state.confirmLabel ?? text.confirm}
          </button>
        </footer>
      </div>
    </div>
  );
}
