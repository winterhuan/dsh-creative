export type Model = { id: string; label: string };
export declare function parseModelList(payload: unknown, kind: "openai" | "anthropic"): Model[];
export declare function appendVersionedPath(base: string, suffix: string): URL;
export declare function classifyProviderFailure(message: string | null): boolean;
export declare function mergeModels(fresh: Model[], current?: Array<Record<string, unknown> & { id?: string; label?: string; isDefault?: boolean }>): {
  models: Array<Record<string, unknown> & { id: string; label: string; isDefault: boolean }>;
  added: number;
  removed: number;
};
