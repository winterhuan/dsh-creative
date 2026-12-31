export type Category =
  "writing" | "study" | "work" | "coding" | "life" | "custom";

export interface Prompt {
  id: string;
  sourceKey: string;
  title: string;
  category: Category;
  description: string;
  text: string;
  tags: string[];
  sourceName: string;
  sourceHref: string | null;
  license: string;
  sourceAttribution?: string;
  sourceNote?: string;
}

export interface SourceRecord {
  text: string;
  contributor: string;
}

export interface LibraryState {
  favorites: string[];
  overrides: Record<string, string>;
  customPrompts: Prompt[];
}

export interface LibraryStateStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
