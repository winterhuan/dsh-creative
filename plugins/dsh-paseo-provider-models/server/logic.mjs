import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export function catalogPaths(home) {
  const dataDir = join(home, "plugin-data", "provider-model-catalog");
  return { home, config: join(home, "config.json"), dataDir, state: join(dataDir, "state.json") };
}

export function paseoModelsArgs(home, providerId) {
  return ["--home", home, "provider", "models", providerId, "--thinking", "--json"];
}

export async function bundledCodexModels() {
  try {
    const { stdout } = await promisify(execFile)("codex", ["debug", "models", "--bundled"], { timeout: 5_000, maxBuffer: 8_000_000 });
    return parseModelList(JSON.parse(stdout), "openai");
  } catch {
    // Older or missing Codex CLIs must not block the provider's model refresh.
    return [];
  }
}

export function thinkingOptionsFor(item) {
  const levels = Array.isArray(item.thinkingOptions) ? item.thinkingOptions
    : item.thinkingOptionIds ?? item.supported_reasoning_levels;
  if (!Array.isArray(levels)) return [];
  const defaultId = item.defaultThinkingOptionId ?? item.default_reasoning_level;
  const seen = new Set();
  return levels.flatMap((level) => {
    const option = asObject(level);
    const id = typeof level === "string" ? level : option.id ?? option.effort;
    if (typeof id !== "string" || !id.trim() || seen.has(id)) return [];
    seen.add(id);
    const label = typeof option.label === "string" ? option.label : id;
    return [{ id, label, ...(id === defaultId || option.isDefault === true ? { isDefault: true } : {}) }];
  });
}

export function fillThinkingOptions(models, source, codex) {
  const options = new Map(source.map((model) => [model.id, model.thinkingOptions]));
  return models.map((model) => {
    if (model.thinkingOptions?.length) return model;
    const key = codex ? model.id.split("/").at(-1) : model.id;
    const levels = options.get(key);
    return levels?.length ? { ...model, thinkingOptions: levels } : model;
  });
}

export function modelCapabilityKey(id) {
  return id.toLowerCase().replace(/^[^/]+\//, "").replace(/[-_.: /]+/g, "");
}

export function buildThinkingRegistry(providers, bundled = []) {
  const candidates = new Map();
  const add = (model) => {
    if (!model.thinkingOptions?.length) return;
    const key = modelCapabilityKey(model.id);
    const signature = model.thinkingOptions.map((option) => option.id).join("\u0000");
    const entries = candidates.get(key) ?? [];
    const prior = entries.find((entry) => entry.signature === signature);
    if (prior) prior.count += 1;
    else entries.push({ count: 1, signature, options: model.thinkingOptions });
    candidates.set(key, entries);
  };
  for (const provider of Object.values(providers)) for (const model of provider.models ?? []) add(model);
  for (const model of bundled) add(model);
  return new Map([...candidates].map(([key, entries]) => [key, entries.sort((a, b) => b.count - a.count || b.options.length - a.options.length)[0].options]));
}

export function fillThinkingOptionsFromRegistry(models, registry) {
  return models.map((model) => {
    if (model.thinkingOptions?.length) return model;
    const options = registry.get(modelCapabilityKey(model.id));
    return options?.length ? { ...model, thinkingOptions: options } : model;
  });
}

export function parseModelList(payload, kind) {
  const body = asObject(payload);
  const rows = Array.isArray(payload) ? payload : Array.isArray(body.data) ? body.data : Array.isArray(body.models) ? body.models : null;
  if (!rows) throw new Error("响应中没有模型列表");
  const models = rows.flatMap((value) => {
    const item = asObject(value);
    const rawId = kind === "anthropic" ? item.id ?? item.name : item.id ?? item.model ?? item.slug;
    if (typeof rawId !== "string" || !rawId.trim()) return [];
    const id = rawId.trim().replace(/^models\//, "");
    const label = typeof item.display_name === "string" ? item.display_name
      : typeof item.displayName === "string" ? item.displayName
        : typeof item.name === "string" ? item.name
          : typeof item.model === "string" ? item.model : id;
    const thinkingOptions = thinkingOptionsFor(item);
    const supportsImage = Array.isArray(item.input_modalities) && item.input_modalities.includes("image");
    return [{ id, label, ...(thinkingOptions.length ? { thinkingOptions } : {}), ...(supportsImage ? { supportsImage } : {}) }];
  });
  if (!models.length) throw new Error("响应中没有可用的模型 ID");
  return models;
}

export function appendVersionedPath(base, suffix) {
  const url = new URL(base);
  const current = url.pathname.replace(/\/+$/, "");
  const version = suffix.match(/^\/v\d+(?:beta)?/i)?.[0];
  if (!current || current === "/") url.pathname = suffix;
  else if (version && current.endsWith(version)) url.pathname = `${current}${suffix.slice(version.length)}`;
  else if (current.endsWith(suffix)) url.pathname = current;
  else url.pathname = `${current}${suffix}`;
  return url;
}

export function classifyProviderFailure(message) {
  if (!message) return null;
  if (/\b(?:401|403)\b|unauthorized|forbidden|authentication/i.test(message)) return "authentication";
  if (/\b408\b|timed?\s*out|timeout/i.test(message)) return "timeout";
  if (/\b429\b|rate.?limit|overload/i.test(message)) return "rate_limit";
  if (/\b(?:404|5\d\d)\b|server error/i.test(message)) return "server";
  if (/ECONN(?:RESET|REFUSED|ABORTED)|ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH|ETIMEDOUT|fetch failed|network|connection|TLS|socket/i.test(message)) return "network";
  return null;
}

export function mergeModels(fresh, current = []) {
  const old = new Map((current ?? []).filter((item) => typeof item.id === "string").map((item) => [item.id, item]));
  const ids = new Set(fresh.map((item) => item.id));
  const models = fresh.map(({ id, label, thinkingOptions }) => {
    const prior = old.get(id) ?? {};
    const merged = { ...prior, id, label: typeof prior.label === "string" ? prior.label : label, isDefault: prior.isDefault === true };
    if (thinkingOptions?.length && !prior.thinkingOptions?.length) merged.thinkingOptions = thinkingOptions;
    return merged;
  });
  return { models, added: fresh.filter((item) => !old.has(item.id)).length, removed: [...old.keys()].filter((id) => !ids.has(id)).length };
}
