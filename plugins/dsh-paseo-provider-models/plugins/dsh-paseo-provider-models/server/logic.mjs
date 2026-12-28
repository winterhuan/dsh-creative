function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

export function parseModelList(payload, kind) {
  const body = asObject(payload);
  const rows = Array.isArray(body.data) ? body.data : Array.isArray(body.models) ? body.models : null;
  if (!rows) throw new Error("响应中没有模型列表");
  const models = rows.flatMap((value) => {
    const item = asObject(value);
    const rawId = kind === "anthropic" ? item.id ?? item.name : item.id ?? item.model;
    if (typeof rawId !== "string" || !rawId.trim()) return [];
    const id = rawId.trim().replace(/^models\//, "");
    const label = typeof item.display_name === "string" ? item.display_name
      : typeof item.displayName === "string" ? item.displayName
        : typeof item.name === "string" ? item.name : id;
    return [{ id, label }];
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
  if (!message) return false;
  return /(?:\b(?:401|403|408|429|5\d\d)\b)|ECONN(?:RESET|REFUSED)|ENOTFOUND|EAI_AGAIN|timed?\s*out|network|overload|rate.?limit|connection|TLS|socket/i.test(message);
}

export function mergeModels(fresh, current = []) {
  const old = new Map((current ?? []).filter((item) => typeof item.id === "string").map((item) => [item.id, item]));
  const ids = new Set(fresh.map((item) => item.id));
  const models = fresh.map(({ id, label }) => {
    const prior = old.get(id) ?? {};
    return { ...prior, id, label: typeof prior.label === "string" ? prior.label : label, isDefault: prior.isDefault === true };
  });
  return { models, added: fresh.filter((item) => !old.has(item.id)).length, removed: [...old.keys()].filter((id) => !ids.has(id)).length };
}
