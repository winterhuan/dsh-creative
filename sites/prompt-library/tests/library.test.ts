import assert from "node:assert/strict";
import test from "node:test";
import {
  fillVariables,
  filterPrompts,
  getVariables,
  isPrompt,
  loadLibraryState,
  mergeLibraryState,
  parseLibraryImport,
  saveLibraryState,
  STORAGE_KEY,
} from "../src/library.ts";
import type { Prompt } from "../src/types.ts";

const prompt: Prompt = {
  id: "one",
  sourceKey: "one",
  title: "文章润色",
  category: "writing",
  description: "润色中文文章",
  text: "请修改{{文章}}，目标是{{目标}}。",
  tags: ["写作"],
  sourceName: "test",
  sourceHref: null,
  license: "CC0",
};
const custom: Prompt = { ...prompt, id: "custom-one", category: "custom" };

test("search filters titles, descriptions, tags and categories", () => {
  assert.deepEqual(filterPrompts([prompt], "写作", "all", []), [prompt]);
  assert.deepEqual(filterPrompts([prompt], "不存在", "all", []), []);
  assert.deepEqual(filterPrompts([prompt], "", "coding", []), []);
  assert.deepEqual(filterPrompts([prompt], "", "favorites", ["one"]), [prompt]);
});

test("variables are unique and unresolved values remain visible", () => {
  assert.deepEqual(getVariables("{{文章}} {{目标}} {{文章}}"), [
    "文章",
    "目标",
  ]);
  assert.equal(
    fillVariables("{{文章}} 和 {{目标}}", { 文章: "样稿" }),
    "样稿 和 【目标】",
  );
});

test("library state persists and malformed stored data is not overwritten", () => {
  let value: string | null = null;
  const storage = {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
  const state = {
    favorites: ["one"],
    overrides: { one: "已编辑" },
    customPrompts: [custom],
  };
  saveLibraryState(storage, state);
  assert.equal(STORAGE_KEY, "yanji-library-v1");
  assert.deepEqual(loadLibraryState(storage), state);
  value = "{bad json";
  assert.throws(() => loadLibraryState(storage));
  assert.equal(value, "{bad json");
});

test("imports reject malformed prompts and accept a valid backup", () => {
  assert.equal(isPrompt(prompt), true);
  assert.throws(() =>
    parseLibraryImport(
      JSON.stringify({
        version: 1,
        favorites: [],
        overrides: {},
        customPrompts: [{}],
      }),
    ),
  );
  assert.deepEqual(
    parseLibraryImport(
      JSON.stringify({
        version: 1,
        favorites: ["one"],
        overrides: {},
        customPrompts: [custom],
      }),
    ),
    {
      favorites: ["one"],
      overrides: {},
      customPrompts: [custom],
    },
  );
});

test("imports reject unsupported versions, invalid overrides and duplicate IDs", () => {
  const valid = {
    version: 1,
    favorites: [],
    overrides: {},
    customPrompts: [custom],
  };
  assert.throws(() =>
    parseLibraryImport(JSON.stringify({ ...valid, version: 2 })),
  );
  assert.throws(() =>
    parseLibraryImport(
      JSON.stringify({ ...valid, overrides: { one: { invalid: true } } }),
    ),
  );
  assert.throws(() =>
    parseLibraryImport(
      JSON.stringify({ ...valid, customPrompts: [custom, custom] }),
    ),
  );
  assert.throws(() =>
    parseLibraryImport(JSON.stringify({ ...valid, customPrompts: [prompt] })),
  );
  assert.throws(() =>
    parseLibraryImport(
      '{"version":1,"favorites":[],"overrides":{"__proto__":"bad"},"customPrompts":[]}',
    ),
  );
});

test("source URLs cannot execute scripts, use third-party hosts or contain credentials", () => {
  assert.equal(
    isPrompt({ ...custom, sourceHref: "javascript:alert(1)" }),
    false,
  );
  assert.equal(
    isPrompt({ ...custom, sourceHref: "https://example.com/prompt" }),
    false,
  );
  assert.equal(
    isPrompt({
      ...custom,
      sourceHref: "https://user:password@github.com/f/prompts.chat",
    }),
    false,
  );
  assert.equal(
    isPrompt({ ...custom, sourceHref: "https://github.com/f/prompts.chat" }),
    true,
  );
});

test("imported custom prompts enforce field and collection size limits", () => {
  assert.equal(isPrompt({ ...custom, description: "x".repeat(501) }), false);
  assert.equal(
    isPrompt({ ...custom, tags: Array.from({ length: 11 }, () => "tag") }),
    false,
  );
  assert.throws(() =>
    parseLibraryImport(
      JSON.stringify({
        version: 1,
        favorites: [],
        overrides: {},
        customPrompts: Array.from({ length: 501 }, (_, index) => ({
          ...custom,
          id: `custom-${index}`,
        })),
      }),
    ),
  );
});

test("search includes full prompt bodies and requires every search token", () => {
  assert.deepEqual(filterPrompts([prompt], "文章 目标", "all", []), [prompt]);
  assert.deepEqual(filterPrompts([prompt], "文章 不存在", "all", []), []);
});

test("variable substitution does not interpret replacement characters or alter code braces", () => {
  assert.equal(
    fillVariables("{{文章}} {{文章}} { keep }", { 文章: "$&" }),
    "$& $& { keep }",
  );
  assert.deepEqual(getVariables("no variables"), []);
  assert.equal(
    fillVariables("{{constructor}} {{toString}} {{__proto__}}", {}),
    "【constructor】 【toString】 【__proto__】",
  );
  assert.equal(
    fillVariables("{{constructor}}", { constructor: "已填写" }),
    "已填写",
  );
});

test("backup merge preserves existing custom IDs and validates the combined size", () => {
  const current = {
    favorites: ["one"],
    overrides: { one: "existing" },
    customPrompts: [custom],
  };
  const incoming = {
    favorites: ["two"],
    overrides: { one: "imported" },
    customPrompts: [{ ...custom, title: "imported title" }],
  };
  const merged = mergeLibraryState(current, incoming);
  assert.deepEqual(merged.favorites, ["one", "two"]);
  assert.equal(merged.overrides.one, "imported");
  assert.equal(merged.customPrompts[0].title, custom.title);
  const full = {
    ...current,
    customPrompts: Array.from({ length: 500 }, (_, index) => ({
      ...custom,
      id: `custom-${index}`,
    })),
  };
  assert.throws(() =>
    mergeLibraryState(full, {
      ...incoming,
      customPrompts: [{ ...custom, id: "custom-extra" }],
    }),
  );
  assert.equal(full.customPrompts.length, 500);
});
