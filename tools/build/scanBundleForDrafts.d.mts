// Types for tools/build/scanBundleForDrafts.mjs.
export type Hit = { file: string; artifact: string; kind: string; form: 'raw' | 'escaped' };
export declare function markerForms(text: string): string[];
export declare function listFiles(dir: string): string[];
export declare function classifyHits(hits: Hit[], identityAllowlist?: Record<string, string>): { permitted: Hit[]; violations: Hit[] };
export declare function scanDirectoryForMarkers(dir: string, markers: Array<{ kind: string; text: string; artifact: string }>):
  { files: number; bytes: number; fileList: Array<{ file: string; bytes: number; sha256: string }>; hits: Hit[] };
