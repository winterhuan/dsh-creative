import assert from "node:assert/strict";
import test from "node:test";
import { appendVersionedPath, classifyProviderFailure, mergeModels, parseModelList } from "../server/logic.mjs";

test("appends model endpoints without duplicating an existing API version", () => {
  assert.equal(appendVersionedPath("https://api.example/v1", "/v1/models").href, "https://api.example/v1/models");
  assert.equal(appendVersionedPath("https://api.example", "/v1/models").href, "https://api.example/v1/models");
  assert.equal(appendVersionedPath("https://api.example/custom/v1/", "/v1/models").href, "https://api.example/custom/v1/models");
});

test("parses OpenAI-compatible and Anthropic model responses", () => {
  assert.deepEqual(parseModelList({ data: [{ id: "model-a", name: "Model A" }, { id: "model-b" }] }, "openai"), [
    { id: "model-a", label: "Model A" }, { id: "model-b", label: "model-b" },
  ]);
  assert.deepEqual(parseModelList({ data: [{ id: "claude-x", display_name: "Claude X" }] }, "anthropic"), [
    { id: "claude-x", label: "Claude X" },
  ]);
  assert.throws(() => parseModelList({ data: [] }, "openai"), /没有可用的模型 ID/);
});

test("merges fetched models while preserving configured labels and defaults", () => {
  const merged = mergeModels([{ id: "keep", label: "Upstream label" }, { id: "new", label: "New model" }], [
    { id: "keep", label: "Local label", isDefault: true, contextWindow: 100 },
    { id: "gone", label: "Gone", isDefault: false },
  ]);
  assert.deepEqual(merged, {
    models: [
      { id: "keep", label: "Local label", isDefault: true, contextWindow: 100 },
      { id: "new", label: "New model", isDefault: false },
    ],
    added: 1,
    removed: 1,
  });
});

test("counts provider-class failures but ignores unrelated agent errors", () => {
  assert.equal(classifyProviderFailure("HTTP 429"), true);
  assert.equal(classifyProviderFailure("request timed out"), true);
  assert.equal(classifyProviderFailure("TypeError: cannot read property"), false);
  assert.equal(classifyProviderFailure(null), false);
});
