type ThinkingOption = { id: string; label: string; isDefault?: boolean };
export type Model = { id: string; label: string; thinkingOptions?: ThinkingOption[]; supportsImage?: boolean };
export declare function bundledCodexModels(): Promise<Model[]>;
export declare function thinkingOptionsFor(item: Record<string, unknown>): ThinkingOption[];
export declare function fillThinkingOptions(models: Model[], source: Model[], codex: boolean): Model[];
export declare function modelCapabilityKey(id: string): string;
export declare function buildThinkingRegistry(providers: Record<string, { models?: Array<Record<string, unknown>> }>, bundled?: Model[]): Map<string, ThinkingOption[]>;
export declare function fillThinkingOptionsFromRegistry(models: Model[], registry: Map<string, ThinkingOption[]>): Model[];
export declare function catalogPaths(home: string): { home: string; config: string; dataDir: string; state: string };
export declare function paseoModelsArgs(home: string, providerId: string): string[];
export declare function parseModelList(payload: unknown, kind: "openai" | "anthropic"): Model[];
export declare function appendVersionedPath(base: string, suffix: string): URL;
export declare function classifyProviderFailure(message: string | null): string | null;
export declare function mergeModels(fresh: Model[], current?: Array<Record<string, unknown> & { id?: string; label?: string; isDefault?: boolean }>): {
  models: Array<Record<string, unknown> & { id: string; label: string; isDefault: boolean }>;
  added: number;
  removed: number;
};
