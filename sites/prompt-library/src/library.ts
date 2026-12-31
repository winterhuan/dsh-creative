import type { LibraryState, LibraryStateStorage, Prompt } from "./types";

export const STORAGE_KEY = "yanji-library-v1";
export const emptyLibraryState: LibraryState = {
  favorites: [],
  overrides: {},
  customPrompts: [],
};

/** Throws on unreadable stored data so callers can preserve the original bytes. */
export function loadLibraryState(storage: LibraryStateStorage): LibraryState {
  const raw = storage.getItem(STORAGE_KEY);
  return raw ? parseLibraryImport(raw) : emptyLibraryState;
}

export function saveLibraryState(
  storage: LibraryStateStorage,
  state: LibraryState,
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...state }));
}

export function filterPrompts(
  prompts: Prompt[],
  query: string,
  category: string,
  favorites: string[],
): Prompt[] {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return prompts.filter((prompt) => {
    if (category === "favorites" && !favorites.includes(prompt.id))
      return false;
    if (
      category !== "all" &&
      category !== "favorites" &&
      prompt.category !== category
    )
      return false;
    const searchable = [
      prompt.title,
      prompt.description,
      prompt.text,
      prompt.sourceKey,
      prompt.sourceName,
      ...prompt.tags,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return tokens.every((token) => searchable.includes(token));
  });
}

export function getVariables(text: string): string[] {
  return [
    ...new Set(
      [...text.matchAll(/\{\{([^{}]+)\}\}/g)]
        .map((match) => match[1].trim())
        .filter(Boolean),
    ),
  ];
}

export function fillVariables(
  text: string,
  values: Record<string, string>,
): string {
  return text.replace(/\{\{([^{}]+)\}\}/g, (_placeholder, raw: string) => {
    const key = raw.trim();
    const value = Object.hasOwn(values, key) ? values[key].trim() : "";
    return value || `【${key}】`;
  });
}

/** Combines a backup without allowing the merged data to exceed storage limits. */
export function mergeLibraryState(
  current: LibraryState,
  incoming: LibraryState,
): LibraryState {
  const merged = {
    version: 1,
    favorites: [...new Set([...current.favorites, ...incoming.favorites])],
    overrides: { ...current.overrides, ...incoming.overrides },
    customPrompts: [
      ...current.customPrompts,
      ...incoming.customPrompts.filter(
        (prompt) =>
          !current.customPrompts.some((existing) => existing.id === prompt.id),
      ),
    ],
  };
  return parseLibraryImport(JSON.stringify(merged));
}

export function isPrompt(value: unknown): value is Prompt {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Prompt>;
  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    item.id.length <= 150 &&
    typeof item.title === "string" &&
    item.title.trim().length > 0 &&
    item.title.length <= 120 &&
    typeof item.description === "string" &&
    item.description.length <= 500 &&
    typeof item.text === "string" &&
    item.text.trim().length > 0 &&
    item.text.length <= 200_000 &&
    typeof item.sourceKey === "string" &&
    item.sourceKey.length <= 160 &&
    typeof item.sourceName === "string" &&
    item.sourceName.length <= 60 &&
    typeof item.license === "string" &&
    item.license.length <= 100 &&
    (item.sourceAttribution === undefined ||
      (typeof item.sourceAttribution === "string" &&
        item.sourceAttribution.length <= 500)) &&
    (item.sourceNote === undefined ||
      (typeof item.sourceNote === "string" &&
        item.sourceNote.length <= 2000)) &&
    Array.isArray(item.tags) &&
    item.tags.length <= 10 &&
    item.tags.every((tag) => typeof tag === "string" && tag.length <= 40) &&
    ["writing", "study", "work", "coding", "life", "custom"].includes(
      item.category ?? "",
    ) &&
    (item.sourceHref === null ||
      (typeof item.sourceHref === "string" &&
        item.sourceHref.length <= 2048 &&
        safeSourceUrl(item.sourceHref)))
  );
}

function safeSourceUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "github.com" &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

/** Validates the complete backup before the application merges any records. */
export function parseLibraryImport(raw: string): LibraryState {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object")
    throw new Error("文件内容不是有效的提示词备份。");
  const value = parsed as Partial<LibraryState> & { version?: unknown };
  if (value.version !== 1) throw new Error("不支持这个备份版本。");
  if (
    !value.overrides ||
    typeof value.overrides !== "object" ||
    Array.isArray(value.overrides) ||
    !Object.entries(value.overrides).every(
      ([key, text]) =>
        !["__proto__", "constructor", "prototype"].includes(key) &&
        typeof text === "string" &&
        text.length <= 200_000,
    ) ||
    Object.keys(value.overrides).length > 5_000
  ) {
    throw new Error("备份中的编辑内容格式不正确。");
  }
  if (
    !Array.isArray(value.customPrompts) ||
    value.customPrompts.length > 500 ||
    !value.customPrompts.every(
      (item) =>
        isPrompt(item) &&
        item.category === "custom" &&
        item.id.startsWith("custom-"),
    ) ||
    new Set(value.customPrompts.map((item) => item.id)).size !==
      value.customPrompts.length
  ) {
    throw new Error("备份中的自定义提示词格式不正确。");
  }
  if (
    !Array.isArray(value.favorites) ||
    value.favorites.length > 5_000 ||
    !value.favorites.every((item) => typeof item === "string")
  ) {
    throw new Error("备份中的收藏列表格式不正确。");
  }
  return {
    overrides: value.overrides,
    customPrompts: value.customPrompts,
    favorites: value.favorites,
  };
}
