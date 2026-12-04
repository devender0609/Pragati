// Types for tools/build/authoredDraftExclusion.mjs (used by tests and vite.config.ts).
import type { Plugin } from 'vite';
import type { AuthoredRegistry } from './authoredRegistrySnapshot.mjs';
export declare const PREVIEW_FLAG: string;
export declare function previewEnabled(value: unknown): boolean;
export declare function publishedOnlyModuleSource(registry: Pick<AuthoredRegistry, 'chapters'>): string;
export declare function demonstrationModuleSource(registry: AuthoredRegistry): string;
export declare function authoredDraftExclusion(): Plugin;
