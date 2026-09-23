import type { WorkspaceCodec } from '../core';

export const defineWorkspaceCodec = <TInput, TOutput>(
  codec: WorkspaceCodec<TInput, TOutput>
): WorkspaceCodec<TInput, TOutput> => codec;

export { zipWorkspaceCodec } from './zip';
