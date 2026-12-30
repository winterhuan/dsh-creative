import type { Model } from "./logic.mjs";

export declare function managesVisionCatalog(config: string): boolean;
export declare function refreshVisionCatalog(home: string, expectedIds: string[], bundled: Model[]): Promise<void>;
