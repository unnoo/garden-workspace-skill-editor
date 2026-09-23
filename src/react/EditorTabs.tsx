import { ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkspaceFileActivity, WorkspacePath } from '../core';
import { useWorkspaceEditorI18n } from './i18n';

interface EditorTabsProps {
  paths: WorkspacePath[];
  activePath: WorkspacePath | null;
  changedPaths: Set<WorkspacePath>;
  activities?: Partial<Record<WorkspacePath, WorkspaceFileActivity>>;
  onSelect(path: WorkspacePath): void;
  onClose(path: WorkspacePath): void;
}

export function EditorTabs({ paths, activePath, changedPaths, activities = {}, onSelect, onClose }: EditorTabsProps) {
  const text = useWorkspaceEditorI18n();
  const viewportRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<WorkspacePath, HTMLDivElement | null>>>({});
  const [overflow, setOverflow] = useState({ left: false, right: false });

  const updateOverflow = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const next = {
      left: viewport.scrollLeft > 1,
      right: Math.ceil(viewport.scrollLeft + viewport.clientWidth) < viewport.scrollWidth - 1,
    };
    setOverflow((current) => {
      if (current.left === next.left && current.right === next.right) return current;
      return next;
    });
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(updateOverflow);
    observer.observe(viewport);
    updateOverflow();
    return () => observer.disconnect();
  }, [updateOverflow]);

  useEffect(() => {
    const timer = window.setTimeout(updateOverflow);
    return () => window.clearTimeout(timer);
  });

  useEffect(() => {
    if (!activePath) return;
    tabRefs.current[activePath]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [activePath]);

  if (paths.length === 0) return null;

  const scroll = (direction: -1 | 1) => {
    viewportRef.current?.scrollBy({ left: direction * 220, behavior: 'smooth' });
  };

  return (
    <div className="workspace-editor__tabs-shell">
      {overflow.left && (
        <button
          type="button"
          className="workspace-editor__tabs-arrow is-left"
          title={text.scrollTabsLeft}
          aria-label={text.scrollTabsLeft}
          onClick={() => scroll(-1)}
        >
          <ChevronLeft size={16} />
        </button>
      )}
      <div
        ref={viewportRef}
        className="workspace-editor__tabs"
        role="tablist"
        aria-label={text.openFiles}
        onScroll={updateOverflow}
        onWheel={(event) => {
          const viewport = viewportRef.current;
          if (!viewport || event.shiftKey || event.deltaY === 0) return;
          if (viewport.scrollWidth > viewport.clientWidth) {
            viewport.scrollLeft += event.deltaY;
          }
        }}
      >
        {paths.map((path) => {
          const activity = activities[path];
          return (
            <div
              key={path}
              ref={(element) => {
                tabRefs.current[path] = element;
              }}
              className={`workspace-editor__tab${activePath === path ? ' is-active' : ''}`}
              title={activity?.message ?? path}
            >
              <button
                type="button"
                role="tab"
                aria-selected={activePath === path}
                className="workspace-editor__tab-main"
                onClick={() => onSelect(path)}
              >
                <span className="workspace-editor__tab-name">{path.split('/').pop()}</span>
              </button>
              {activity?.state === 'saving' || activity?.state === 'loading' ? (
                <LoaderCircle className="workspace-editor__spin" size={13} />
              ) : activity?.state === 'error' ? (
                <CircleAlert className="workspace-editor__activity-error" size={13} />
              ) : changedPaths.has(path) ? (
                <span className="workspace-editor__change-dot" title={text.changedStatus} />
              ) : null}
              <button
                type="button"
                className="workspace-editor__tab-close"
                aria-label={text.closeFile(path)}
                onClick={(event) => {
                  event.stopPropagation();
                  onClose(path);
                }}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
      {overflow.right && (
        <button
          type="button"
          className="workspace-editor__tabs-arrow is-right"
          title={text.scrollTabsRight}
          aria-label={text.scrollTabsRight}
          onClick={() => scroll(1)}
        >
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
