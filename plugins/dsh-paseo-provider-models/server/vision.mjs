import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { parse } from "smol-toml";

const managedLine = /^model_catalog_json[ \t]*=[^\r\n]+# paseo:refresh-vision[ \t]*$/m;

export function managesVisionCatalog(config) {
  return managedLine.test(config);
}

// Keep the proxy's full model records. Only the terminal route component is a model slug.
export function correctImageInputs(catalog, bundled) {
  const vision = new Set(bundled.filter((model) => model.supportsImage).map((model) => model.id));
  const models = catalog.models.map((model) => {
    const inputs = model.input_modalities;
    if (!Array.isArray(inputs) || !inputs.includes("text") || inputs.includes("image") ||
        !vision.has(model.slug.split("/").at(-1))) return model;
    return { ...model, input_modalities: [...inputs, "image"] };
  });
  return { ...catalog, models };
}

async function discoverModels(home) {
  const { stdout } = await promisify(execFile)("codex", ["debug", "models"], {
    cwd: home, env: { ...process.env, CODEX_HOME: home }, timeout: 30_000, maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(stdout);
}

export async function refreshVisionCatalog(home, expectedIds, bundled, discover = discoverModels) {
  const configPath = join(home, "config.toml");
  const path = join(home, "vision-models.json");
  const config = await readFile(configPath, "utf8");
  if (!managesVisionCatalog(config) || parse(config).model_catalog_json !== path) throw new Error("Unmanaged Codex catalog");
  if (!expectedIds.length || !bundled.some((model) => model.supportsImage)) throw new Error("Missing Codex capabilities");
  const previous = await readFile(path, "utf8");
  const priorInputs = new Map(JSON.parse(previous).models.map((model) => [model.slug, model.input_modalities]));
  const temp = await mkdtemp(join(home, ".model-refresh-"));
  try {
    // Never discover through our own override or a stale cache. Codex can silently fall back
    // to the bundled catalog on network/auth failures without creating a provider cache.
    await writeFile(join(temp, "config.toml"), config.replace(managedLine, ""), { mode: 0o600 });
    await copyFile(join(home, "auth.json"), join(temp, "auth.json"));
    const catalog = await discover(temp);
    const cache = JSON.parse(await readFile(join(temp, "models_cache.json"), "utf8"));
    const cached = new Set(cache.models.map((model) => model.slug));
    const ids = new Set(catalog.models.map((model) => model.slug));
    if (ids.size !== catalog.models.length || ids.size !== cached.size ||
        [...ids].some((id) => !cached.has(id)) || expectedIds.some((id) => !ids.has(id))) {
      throw new Error("Incomplete Codex catalog");
    }
    for (const model of catalog.models) {
      if (typeof model.slug !== "string" || !Array.isArray(model.input_modalities) || !model.input_modalities.length) {
        throw new Error("Invalid Codex model");
      }
      const inputs = priorInputs.get(model.slug);
      if (Array.isArray(inputs)) {
        model.input_modalities = [...new Set([...model.input_modalities, ...inputs])];
      }
    }
    const corrected = correctImageInputs(catalog, bundled);
    const next = JSON.stringify(corrected);
    if (next === previous) return;
    const staged = join(temp, "vision-models.json");
    await writeFile(staged, next, { mode: 0o600 });
    if (await readFile(configPath, "utf8") !== config || await readFile(path, "utf8") !== previous) {
      throw new Error("Codex configuration changed during refresh");
    }
    await rename(staged, path);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
