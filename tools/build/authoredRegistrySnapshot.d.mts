// Types for tools/build/authoredRegistrySnapshot.mjs.
export type RegistrySection = { contentArtifactId: string; reviewStatus: string; [k: string]: unknown };
export type AuthoredRegistry = {
  chapters: Array<{ officialChapterId: string; title: string; sections: RegistrySection[] }>;
  demonstration: { artifactId: string; exports: Record<string, unknown>; contentFingerprint: string };
};
export type Marker = { kind: 'artifactId' | 'goal' | 'explanation' | 'workedExample' | 'summary'; text: string };
export declare const PAYLOAD_REGISTRY: string;
export declare const DEMONSTRATION_PAYLOAD: string;
export declare const PAYLOAD_MODULES: string[];
export declare const IDENTITY_REFERENCES: Record<string, string>;
export declare function loadAuthoredRegistry(root: string): Promise<AuthoredRegistry>;
export declare function isPublished(section: { reviewStatus: string }): boolean;
export declare function payloadMarkers(section: unknown): Marker[];
