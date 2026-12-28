import assert from "node:assert/strict";
import test from "node:test";
import { appendVersionedPath, buildThinkingRegistry, catalogPaths, classifyProviderFailure, fillThinkingOptions, fillThinkingOptionsFromRegistry, mergeModels, paseoModelsArgs, parseModelList } from "../server/logic.mjs";

test("keeps provider catalogs and discovery commands scoped to each Paseo home", () => {
  const first = catalogPaths("/tmp/paseo-host-a");
  const second = catalogPaths("/tmp/paseo-host-b");
  assert.notEqual(first.config, second.config);
  assert.notEqual(first.state, second.state);
  assert.deepEqual(paseoModelsArgs(first.home, "codebuddy"), ["--home", "/tmp/paseo-host-a", "provider", "models", "codebuddy", "--thinking", "--json"]);
  assert.deepEqual(paseoModelsArgs(second.home, "codebuddy"), ["--home", "/tmp/paseo-host-b", "provider", "models", "codebuddy", "--thinking", "--json"]);
});

test("keeps Paseo thinking options through discovery and merge without replacing local choices", () => {
  const fresh = parseModelList([
    { id: "a", model: "A", thinkingOptionIds: ["low", "high"], defaultThinkingOptionId: "high", thinkingOptions: "low, high" },
    { id: "b", thinkingOptionIds: [], thinkingOptions: "none" },
  ], "openai");
  const { models } = mergeModels(fresh, [{ id: "a", label: "Local" }]);
  assert.deepEqual(models[0].thinkingOptions, [{ id: "low", label: "low" }, { id: "high", label: "high", isDefault: true }]);
  assert.equal(models[1].thinkingOptions, undefined);
  const local = [{ id: "low", label: "Fast", isDefault: true }];
  assert.deepEqual(mergeModels(fresh, [{ id: "a", thinkingOptions: local }]).models[0].thinkingOptions, local);
});

test("fills missing Codex levels by exact slug, preserving route IDs and direct metadata", () => {
  const bundled = parseModelList({ models: [{ slug: "gpt-test", supported_reasoning_levels: [{ effort: "low" }, { effort: "high" }], default_reasoning_level: "low" }] }, "openai");
  const fresh = parseModelList({ data: [
    { id: "route/gpt-test" }, { id: "gpt-test-preview" }, { id: "gpt-test", supported_reasoning_levels: [{ effort: "medium" }] },
  ] }, "openai");
  const { models } = mergeModels(fillThinkingOptions(fresh, bundled, true));
  assert.equal(models[0].id, "route/gpt-test");
  assert.deepEqual(models[0].thinkingOptions, [{ id: "low", label: "low", isDefault: true }, { id: "high", label: "high" }]);
  assert.equal(models[1].thinkingOptions, undefined);
  assert.deepEqual(models[2].thinkingOptions, [{ id: "medium", label: "medium" }]);
  assert.equal(fillThinkingOptions(fresh, bundled, false)[0].thinkingOptions, undefined);
});

test("infers missing levels from the majority capability of the same model", () => {
  const providers = {
    first: { models: [{ id: "gpt-6-astra", label: "A", thinkingOptions: [{ id: "low", label: "low" }, { id: "high", label: "high" }] }] },
    second: { models: [{ id: "gpt-6-astra", label: "A", thinkingOptions: [{ id: "low", label: "low" }, { id: "high", label: "high" }] }] },
    third: { models: [{ id: "gpt-6-astra", label: "A", thinkingOptions: [{ id: "low", label: "low" }] }] },
  };
  const registry = buildThinkingRegistry(providers);
  const filled = fillThinkingOptionsFromRegistry([{ id: "route/gpt-6-astra", label: "A" }, { id: "unknown", label: "U" }], registry);
  assert.deepEqual(filled[0].thinkingOptions, providers.first.models[0].thinkingOptions);
  assert.equal(filled[1].thinkingOptions, undefined);
});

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
  assert.deepEqual(parseModelList([{ id: "hy4std", model: "Hy4" }], "openai"), [
    { id: "hy4std", label: "Hy4" },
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
  assert.equal(classifyProviderFailure("HTTP 429"), "rate_limit");
  assert.equal(classifyProviderFailure("request timed out"), "timeout");
  assert.equal(classifyProviderFailure("HTTP 502"), "server");
  assert.equal(classifyProviderFailure("TypeError: fetch failed"), "network");
  assert.equal(classifyProviderFailure("TypeError: cannot read property"), null);
  assert.equal(classifyProviderFailure(null), null);
});
