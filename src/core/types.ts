export type WorkspacePath = `/${string}`;

export interface TextWorkspaceFile {
  kind: 'text';
  content: string;
  language?: string;
}

export interface BinaryWorkspaceFile {
  kind: 'binary';
  content: Uint8Array;
  mediaType?: string;
}

export interface FolderWorkspaceFile {
  kind: 'folder';
}

export type WorkspaceFile = TextWorkspaceFile | BinaryWorkspaceFile | FolderWorkspaceFile;
export type WorkspaceFiles = Record<WorkspacePath, WorkspaceFile>;

export interface WorkspaceSnapshot {
  files: WorkspaceFiles;
  revision?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkspaceChange {
  snapshot: WorkspaceSnapshot;
  changedPaths: WorkspacePath[];
  isDirty: boolean;
}

export type WorkspaceChangeType = 'added' | 'modified' | 'deleted';

export interface WorkspaceFileChange {
  path: WorkspacePath;
  type: WorkspaceChangeType;
  before?: WorkspaceFile;
  after?: WorkspaceFile;
}

export interface ValidationIssue {
  path?: WorkspacePath;
  severity: 'error' | 'warning';
  message: string;
  code?: string;
}

export type WorkspaceFileActivityState = 'loading' | 'saving' | 'error';

export interface WorkspaceFileActivity {
  state: WorkspaceFileActivityState;
  message?: string;
}

export interface WorkspaceValidator {
  id: string;
  validate(snapshot: WorkspaceSnapshot): ValidationIssue[] | Promise<ValidationIssue[]>;
}

export interface WorkspaceFormatter {
  id: string;
  supports(path: WorkspacePath, file: TextWorkspaceFile): boolean;
  format(path: WorkspacePath, file: TextWorkspaceFile): string | Promise<string>;
}

export interface WorkspaceCodec<TInput = Blob, TOutput = Blob> {
  id: string;
  decode(input: TInput): Promise<WorkspaceSnapshot>;
  encode(snapshot: WorkspaceSnapshot): Promise<TOutput>;
}

export interface WorkspaceRevision {
  id: string;
  label: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
}

export interface WorkspacePersistenceAdapter<TRevision extends WorkspaceRevision = WorkspaceRevision> {
  listRevisions(): Promise<TRevision[]>;
  load(revisionId?: string): Promise<WorkspaceSnapshot>;
  save(snapshot: WorkspaceSnapshot, options?: { baseRevisionId?: string }): Promise<WorkspaceSnapshot | undefined>;
}

export interface WorkspaceCommandContext {
  snapshot: WorkspaceSnapshot;
  baseline?: WorkspaceSnapshot;
  activePath: WorkspacePath | null;
  changedPaths: WorkspacePath[];
  validate(): Promise<ValidationIssue[]>;
}

export interface WorkspaceCommand {
  id: string;
  label: string;
  disabled?: (context: WorkspaceCommandContext) => boolean;
  run(context: WorkspaceCommandContext): void | Promise<void>;
}
