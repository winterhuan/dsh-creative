import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parse } from "smol-toml";
import { parseModelList } from "../server/logic.mjs";
import { correctImageInputs, refreshVisionCatalog } from "../server/vision.mjs";

const bundled = parseModelList({ models: [
  { slug: "gpt-test", input_modalities: ["text", "image", "audio"] },
  { slug: "text-only", input_modalities: ["text"] },
] }, "openai");
const model = { slug: "gpt-test", input_modalities: ["text"], default_reasoning_level: "low" };

test("adds only image, matches the exact routed slug, and retains other metadata", () => {
  const routed = { ...model, slug: "route/gpt-test", input_modalities: ["text", "audio"] };
  const unchanged = [
    { ...model, slug: "gpt-test-preview" }, { ...model, slug: "text-only" },
    { ...model, input_modalities: ["text", "image", "audio"] }, { slug: "gpt-test" },
  ];
  const input = { extra: 1, models: [model, routed, ...unchanged] };
  const corrected = correctImageInputs(input, bundled);
  assert.deepEqual(corrected, { extra: 1, models: [
    { ...model, input_modalities: ["text", "image"] },
    { ...routed, input_modalities: ["text", "audio", "image"] }, ...unchanged,
  ] });
  assert.deepEqual(model.input_modalities, ["text"]);
  assert.deepEqual(correctImageInputs(corrected, bundled), corrected);
});

async function fixture(t) {
  const home = await mkdtemp(join(tmpdir(), "paseo-vision-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const file = join(home, "vision-models.json");
  const config = `model_catalog_json = ${JSON.stringify(file)} # paseo:refresh-vision\nmodel = "gpt-test"\n`;
  await writeFile(join(home, "config.toml"), config);
  await writeFile(join(home, "auth.json"), "{}");
  await writeFile(file, JSON.stringify({ models: [{ ...model, input_modalities: ["text", "image", "audio"] }] }));
  return { home, file, config };
}

test("refreshes a managed catalog in an isolated Codex home, preserving inputs and new models", async (t) => {
  const { home, file, config } = await fixture(t);
  const next = { ...model, slug: "new" };
  const discover = async (dir) => {
    assert.notEqual(dir, home);
    assert.deepEqual({ ...parse(await readFile(join(dir, "config.toml"), "utf8")) }, { model: "gpt-test" });
    assert.equal(await readFile(join(dir, "auth.json"), "utf8"), "{}");
    await writeFile(join(dir, "models_cache.json"), JSON.stringify({ models: [model, next] }));
    return { models: [model, next] };
  };
  await refreshVisionCatalog(home, [model.slug, next.slug], bundled, discover);
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), { models: [
    { ...model, input_modalities: ["text", "image", "audio"] }, next,
  ] });
  assert.equal(await readFile(join(home, "config.toml"), "utf8"), config);
  assert.deepEqual((await readdir(home)).sort(), ["auth.json", "config.toml", "vision-models.json"]);
});

test("does not replace the previous file on fallback, missing IDs, failure or an unmanaged override", async (t) => {
  const { home, file, config } = await fixture(t);
  const before = await readFile(file, "utf8");
  const partial = async (dir) => {
    await writeFile(join(dir, "models_cache.json"), JSON.stringify({ models: [model] }));
    return { models: [model] };
  };
  await assert.rejects(refreshVisionCatalog(home, [model.slug], bundled, async () => ({ models: [model] })));
  await assert.rejects(refreshVisionCatalog(home, [model.slug, "missing"], bundled, partial));
  await assert.rejects(refreshVisionCatalog(home, [model.slug], [], partial));
  await assert.rejects(refreshVisionCatalog(home, [model.slug], bundled, async (dir) => {
    await partial(dir);
    return { models: [{ slug: model.slug }] };
  }));
  await assert.rejects(refreshVisionCatalog(home, [model.slug], bundled, async () => { throw new Error("offline"); }));
  await assert.rejects(refreshVisionCatalog(home, [model.slug], bundled, async (dir) => {
    await writeFile(join(home, "config.toml"), config.replace(" # paseo:refresh-vision", ""));
    await partial(dir);
    return { models: [{ ...model, display_name: "changed" }] };
  }));
  await assert.rejects(refreshVisionCatalog(home, [model.slug], bundled, partial));
  assert.equal(await readFile(file, "utf8"), before);
  assert.deepEqual((await readdir(home)).sort(), ["auth.json", "config.toml", "vision-models.json"]);
});
