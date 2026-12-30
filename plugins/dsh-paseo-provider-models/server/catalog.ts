import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import type { ChildProcess, ChildProcessWithoutNullStreams } from "node:child_process";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { parse } from "smol-toml";
import { managesVisionCatalog, refreshVisionCatalog } from "./vision.mjs";
import type { CatalogSnapshot } from "../shared/catalog";
import { appendVersionedPath, buildThinkingRegistry, bundledCodexModels, catalogPaths, classifyProviderFailure, fillThinkingOptionsFromRegistry, mergeModels, paseoModelsArgs, parseModelList, thinkingOptionsFor, type Model } from "./logic.mjs";

type ProviderConfig = {
  extends?: string;
  label?: string;
  enabled?: boolean;
  env?: Record<string, string>;
  models?: Array<Record<string, unknown> & { id?: string; label?: string; isDefault?: boolean }>;
};
type PaseoConfig = { agents?: { providers?: Record<string, ProviderConfig> } };
type Result = NonNullable<CatalogSnapshot["refresh"]>["results"][number];
type Turn = {
  key: string;
  providerId: string;
  model: string | null;
  kind: "success" | "provider_failure";
  failureCategory?: string;
  at: number;
};
type Persisted = {
  turns: Turn[];
  refresh: CatalogSnapshot["refresh"];
  recordedSince: string | null;
  quotas?: Record<string, CatalogSnapshot["providers"][number]["quota"]>;
  quotaVersion?: number;
};
type Target = { url: URL; headers: Record<string, string>; kind: "openai" | "anthropic"; visionHome?: string };
const DEFAULT_PERSISTED: Persisted = { turns: [], refresh: null, recordedSince: null };
const MAX_TURNS = 10_000;
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const QUOTA_REFRESH_MS = 30 * 60 * 1000;
const SKIP_PATTERN = /(?:^|[-_ ])(?:666|gemini|agy)(?:$|[-_ ])/i;

function paths(configuredHome?: string) {
  const home = configuredHome || process.env.PASEO_HOME || join(homedir(), ".paseo");
  return catalogPaths(home);
}

function spawnPaseo(args: string[], stdio: ["ignore", "pipe", "pipe"]): ChildProcessWithoutNullStreams;
function spawnPaseo(args: string[], stdio: "ignore"): ChildProcess;
function spawnPaseo(args: string[], stdio: "ignore" | ["ignore", "pipe", "pipe"]): ChildProcess {
  if (process.platform !== "win32") return spawn("paseo", args, { stdio });

  const cli = join(homedir(), ".local", "bin", "paseo.cmd");
  const command = [`"${cli}"`, ...args.map((arg) => `"${arg.replaceAll('"', '\\"')}"`)].join(" ");
  const commandShell = process.env.ComSpec || join(process.env.SystemRoot || "C:\\Windows", "System32", "cmd.exe");
  return spawn(commandShell, ["/d", "/s", "/c", `"${command}"`], { stdio, windowsVerbatimArguments: true });
}

function asObject(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

async function readConfig(path: string): Promise<PaseoConfig> {
  return JSON.parse(await readFile(path, "utf8")) as PaseoConfig;
}

async function replaceFile(tempPath: string, targetPath: string) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await rename(tempPath, targetPath);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (process.platform !== "win32" || !["EBUSY", "EEXIST", "EPERM"].includes(code ?? "") || attempt >= 5) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50 * 2 ** attempt));
    }
  }
}

async function codexTarget(provider: ProviderConfig): Promise<Target | null> {
  const configuredHome = provider.env?.CODEX_HOME;
  if (!configuredHome) return null;
  const codexHome = isAbsolute(configuredHome) ? configuredHome : resolve(homedir(), configuredHome);
  const source = await readFile(join(codexHome, "config.toml"), "utf8");
  const config = asObject(parse(source));
  const modelProvider = typeof config.model_provider === "string" ? config.model_provider : "openai";
  const modelProviders = asObject(config.model_providers);
  const selected = asObject(modelProviders[modelProvider]);
  const base = typeof selected.base_url === "string" ? selected.base_url : null;
  if (!base) return null;
  const auth = asObject(JSON.parse(await readFile(join(codexHome, "auth.json"), "utf8")));
  const directKey = typeof auth.OPENAI_API_KEY === "string" ? auth.OPENAI_API_KEY : null;
  const token = typeof asObject(auth.tokens).access_token === "string" ? asObject(auth.tokens).access_token as string : null;
  const key = directKey ?? token;
  if (!key) throw new Error("未找到 Codex API 凭据");
  return {
    url: appendVersionedPath(base, "/v1/models"), headers: { authorization: `Bearer ${key}` }, kind: "openai",
    ...(managesVisionCatalog(source) ? { visionHome: codexHome } : {}),
  };
}

async function targetFor(id: string, provider: ProviderConfig): Promise<Target | null> {
  const env = provider.env ?? {};
  if (env.ANTHROPIC_BASE_URL) {
    const key = env.ANTHROPIC_AUTH_TOKEN ?? env.ANTHROPIC_API_KEY;
    if (!key) throw new Error("未配置 Anthropic API 凭据");
    return {
      url: appendVersionedPath(env.ANTHROPIC_BASE_URL, "/v1/models"),
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
      kind: "anthropic",
    };
  }
  if (env.CODEX_HOME) return codexTarget(provider);
  if (/gemini|agy/i.test(id)) return null;
  return null;
}

async function fetchModels(target: Target): Promise<Model[]> {
  let response: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    response = await fetch(target.url, { headers: { accept: "application/json", ...target.headers }, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new Error("请求超时（20 秒）");
    throw new Error("网络连接失败");
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  try {
    return parseModelList(await response.json(), target.kind);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("响应中")) throw error;
    throw new Error("返回内容不是有效的模型目录 JSON");
  }
}

async function fetchPaseoModels(providerId: string, home: string): Promise<Model[]> {
  return new Promise((resolve, reject) => {
    const child = spawnPaseo(paseoModelsArgs(home, providerId), ["ignore", "pipe", "pipe"]);
    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (error?: Error, models?: Model[]) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(models ?? []);
    };
    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      finish(new Error("Paseo 模型发现超时（30 秒）"));
    }, 30_000);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
      if (stdout.length > 2_000_000) {
        child.kill("SIGTERM");
        finish(new Error("Paseo 模型目录响应过大"));
      }
    });
    child.stderr.on("data", (chunk: string) => { stderr = `${stderr}${chunk}`.slice(-4000); });
    child.on("error", () => finish(new Error("无法启动 Paseo 模型发现命令")));
    child.on("close", (code) => {
      if (settled) return;
      if (code !== 0) {
        finish(new Error(stderr.trim() || `Paseo 模型发现命令退出（${code ?? "unknown"}）`));
        return;
      }
      try {
        finish(undefined, parseModelList(JSON.parse(stdout), "openai"));
      } catch (error) {
        finish(error instanceof Error ? error : new Error("Paseo 返回了无效模型目录"));
      }
    });
  });
}

function reloadPaseoConfig(): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawnPaseo(["reload", "--json"], "ignore");
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(ok);
    };
    const timeout = setTimeout(() => {
      child.kill();
      finish(false);
    }, 20_000);
    child.once("error", () => finish(false));
    child.once("close", (code) => finish(code === 0));
  });
}

function providerError(error: unknown): string {
  if (!(error instanceof Error)) return "刷新失败";
  if (/^HTTP \d{3}$/.test(error.message)) return error.message;
  if (error.message === "请求超时（20 秒）" || error.message === "网络连接失败" || error.message.startsWith("响应中") || error.message.startsWith("返回内容")) return error.message;
  if (error.message.includes("API 凭据")) return error.message;
  return "读取 provider 配置失败";
}

export function createCatalogService(options: { home?: string } = {}) {
  const locations = paths(options.home);
  const listeners = new Map<(snapshot: CatalogSnapshot) => void, 24 | 168>();
  let persisted = DEFAULT_PERSISTED;
  let loaded: Promise<void> | null = null;
  let running: Promise<void> | null = null;
  let starting = false;
  let quotaRefresh: Promise<void> | null = null;
  let mutations: Promise<unknown> = Promise.resolve();
  let disposed = false;

  function serialize<T>(task: () => Promise<T>): Promise<T> {
    const next = mutations.catch(() => {}).then(task);
    mutations = next.catch(() => {});
    return next;
  }

  async function ensureLoaded() {
    if (!loaded) loaded = (async () => {
      await mkdir(locations.dataDir, { recursive: true, mode: 0o700 });
      try { persisted = JSON.parse(await readFile(locations.state, "utf8")) as Persisted; }
      catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
      if (!Array.isArray(persisted.turns)) persisted.turns = [];
      persisted.quotas ??= {};
      if ((persisted.quotaVersion ?? 0) < 2) {
        for (const quota of Object.values(persisted.quotas)) {
          if (quota.status === "error") quota.checkedAt = null;
        }
        persisted.quotaVersion = 2;
        await save();
      }
      if (persisted.refresh?.running) {
        persisted.refresh.running = false;
        persisted.refresh.finishedAt = new Date().toISOString();
        persisted.refresh.results = persisted.refresh.results.map((item) => item.status === "pending" ? { ...item, status: "failed", message: "Paseo 重启时刷新中断" } : item);
        await save();
      }
    })();
    return loaded;
  }

  async function save() {
    await mkdir(locations.dataDir, { recursive: true, mode: 0o700 });
    const temp = `${locations.state}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(persisted), { mode: 0o600 });
    await replaceFile(temp, locations.state);
  }

  async function publish() {
    if (!listeners.size || disposed) return;
    await Promise.all([...listeners].map(async ([listener, hours]) => listener(await getSnapshot(hours))));
  }

  async function getSnapshot(hours: 24 | 168): Promise<CatalogSnapshot> {
    await ensureLoaded();
    const config = await readConfig(locations.config);
    const now = Date.now();
    const quotaIsStale = Object.entries(config.agents?.providers ?? {}).some(([id, provider]) => {
      const quota = persisted.quotas?.[id];
      if (quota?.status === "unsupported") return false;
      const checkedAt = quota?.checkedAt;
      return provider.enabled !== false && (!checkedAt || now - Date.parse(checkedAt) >= QUOTA_REFRESH_MS);
    });
    if (quotaIsStale && !quotaRefresh) {
      quotaRefresh = refreshQuotas(config).catch(() => {}).finally(() => { quotaRefresh = null; });
    }
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    const results = new Map((persisted.refresh?.results ?? []).map((item) => [item.providerId, item]));
    const providers = Object.entries(config.agents?.providers ?? {}).map(([id, provider]) => {
      const turns = persisted.turns.filter((turn) => turn.providerId === id && turn.at >= cutoff);
      const successes = turns.filter((turn) => turn.kind === "success").length;
      const failures = turns.filter((turn) => turn.kind === "provider_failure").length;
      const attempts = successes + failures;
      const successfulTurns = turns.filter((turn) => turn.kind === "success");
      const failedTurns = turns.filter((turn) => turn.kind === "provider_failure");
      const lastFailure = failedTurns.reduce<Turn | null>((latest, turn) => !latest || turn.at > latest.at ? turn : latest, null);
      const models = (provider.models ?? []).filter((model) => typeof model.id === "string").map((model) => ({
        id: model.id!, label: typeof model.label === "string" ? model.label : model.id!, isDefault: model.isDefault === true,
        thinkingOptions: thinkingOptionsFor(model),
      }));
      return {
        id,
        label: provider.label ?? id,
        enabled: provider.enabled !== false,
        models,
        result: results.get(id) ?? null,
        quota: persisted.quotas?.[id] ?? { status: "unsupported", remaining: null, unit: null, checkedAt: null },
        availability: {
          lastSuccessAt: successfulTurns.length ? new Date(Math.max(...successfulTurns.map((turn) => turn.at))).toISOString() : null,
          lastFailureAt: failedTurns.length ? new Date(Math.max(...failedTurns.map((turn) => turn.at))).toISOString() : null,
          lastFailureReason: lastFailure?.failureCategory ?? null,
          attempts,
          successes,
          failures,
          successRate: attempts ? successes / attempts : null,
        },
      };
    }).sort((a, b) => a.label.localeCompare(b.label));
    return { providers, refresh: persisted.refresh, recordedSince: persisted.recordedSince };
  }

  async function refreshQuotas(config: PaseoConfig, force = false) {
    const entries = Object.entries(config.agents?.providers ?? {}).filter(([id, provider]) =>
      provider.enabled !== false && persisted.quotas?.[id]?.status !== "unsupported"
      && (force || !persisted.quotas?.[id]?.checkedAt || Date.now() - Date.parse(persisted.quotas[id].checkedAt) >= QUOTA_REFRESH_MS));
    const pending = entries.slice();
    const checkedAt = new Date().toISOString();
    const workers = Array.from({ length: 4 }, async () => {
      while (pending.length) {
        const item = pending.shift();
        if (!item) return;
        const [id, provider] = item;
        let next: CatalogSnapshot["providers"][number]["quota"];
        try {
          const target = await targetFor(id, provider);
          if (!target) {
            next = { status: "unsupported", remaining: null, unit: null, checkedAt };
          } else {
            const url = new URL(target.url);
            url.pathname = url.pathname.replace(/\/models$/, "/usage");
            const authorization = target.headers.authorization
              ?? (target.headers["x-api-key"] ? `Bearer ${target.headers["x-api-key"]}` : null);
            if (!authorization) throw new Error("额度查询凭据不可用");
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10_000);
            let response: Response;
            try {
              response = await fetch(url, {
                headers: { accept: "application/json", authorization },
                signal: controller.signal,
              });
            } finally {
              clearTimeout(timeout);
            }
            if (response.status === 404 || response.status === 405) {
              next = { status: "unsupported", remaining: null, unit: null, checkedAt };
            } else if (!response.ok) {
              next = { status: "error", remaining: null, unit: null, checkedAt };
            } else {
              const body = asObject(await response.json());
              const nested = asObject(body.quota);
              const raw = body.remaining ?? nested.remaining ?? body.balance;
              const remaining = typeof raw === "number" ? raw
                : typeof raw === "string" && raw.trim() ? Number(raw) : NaN;
              const unit = body.unit ?? nested.unit ?? "USD";
              next = Number.isFinite(remaining)
                ? { status: "available", remaining, unit: typeof unit === "string" ? unit : "USD", checkedAt }
                : { status: "unsupported", remaining: null, unit: null, checkedAt };
            }
          }
        } catch {
          next = { status: "error", remaining: null, unit: null, checkedAt };
        }
        await serialize(async () => {
          persisted.quotas ??= {};
          persisted.quotas[id] = next;
          await save();
        });
      }
    });
    await Promise.all(workers);
    await publish();
  }

  async function recordResult(item: Result) {
    await serialize(async () => {
      if (!persisted.refresh) return;
      persisted.refresh.results = persisted.refresh.results.map((prior) => prior.providerId === item.providerId ? item : prior);
      await save();
    });
    await publish();
  }

  async function refresh() {
    if (!persisted.refresh) return;
    const runId = persisted.refresh.id;
    const startConfig = await readConfig(locations.config);
    const entries = Object.entries(startConfig.agents?.providers ?? {});
    const candidates = entries.map(([id, provider]) => ({ id, provider, label: provider.label ?? id }));
    await serialize(async () => {
      if (persisted.refresh?.id !== runId) return;
      persisted.refresh.results = candidates.map(({ id, provider }) => ({
        providerId: id, label: provider.label ?? id, status: "pending", message: "正在查询", added: 0, removed: 0, modelCount: provider.models?.length ?? 0,
      }));
      await save();
    });
    await publish();

    const pending = candidates.slice();
    const successful = new Map<string, Model[]>();
    const needsCodexCapabilities = candidates.some(({ id, provider }) => (provider.extends ?? id) === "codex");
    const bundled = needsCodexCapabilities ? await bundledCodexModels() : [];
    const thinkingRegistry = buildThinkingRegistry(startConfig.agents?.providers ?? {}, bundled);
    const workers = Array.from({ length: 4 }, async () => {
      while (pending.length && persisted.refresh?.id === runId) {
        const item = pending.shift();
        if (!item) return;
        const { id, provider, label } = item;
        if (SKIP_PATTERN.test(id) || SKIP_PATTERN.test(label)) {
          await recordResult({ providerId: id, label, status: "skipped", message: "按规则跳过", added: 0, removed: 0, modelCount: provider.models?.length ?? 0 });
          continue;
        }
        if (provider.enabled === false) {
          await recordResult({ providerId: id, label, status: "skipped", message: "Provider 已禁用", added: 0, removed: 0, modelCount: provider.models?.length ?? 0 });
          continue;
        }
        try {
          const target = await targetFor(id, provider);
          let models = target ? await fetchModels(target) : await fetchPaseoModels(id, locations.home);
          if (target?.visionHome) {
            try {
              await refreshVisionCatalog(target.visionHome, models.map((model) => model.id), bundled);
            } catch {
              await recordResult({ providerId: id, label, status: "failed", message: "Codex 图片输入目录刷新失败，已保留原目录", added: 0, removed: 0, modelCount: provider.models?.length ?? 0 });
              continue;
            }
          }
          models = fillThinkingOptionsFromRegistry(models, thinkingRegistry);
          successful.set(id, models);
          const merged = mergeModels(models, provider.models);
          await recordResult({ providerId: id, label, status: "pending", message: "已查询，等待写入", added: merged.added, removed: merged.removed, modelCount: models.length });
        } catch (error) {
          await recordResult({ providerId: id, label, status: "failed", message: providerError(error), added: 0, removed: 0, modelCount: provider.models?.length ?? 0 });
        }
      }
    });
    await Promise.all(workers);

    if (successful.size) {
      const applied: Array<{ id: string; label: string; added: number; removed: number; count: number }> = [];
      await serialize(async () => {
        const currentBytes = await readFile(locations.config);
        const current = JSON.parse(currentBytes.toString("utf8")) as PaseoConfig;
        for (const [id, fresh] of successful) {
          const provider = current.agents?.providers?.[id];
          const label = candidates.find((item) => item.id === id)?.label ?? id;
          if (!provider) {
            applied.push({ id, label, added: -1, removed: 0, count: 0 });
            continue;
          }
          const merged = mergeModels(fresh, provider.models);
          provider.models = merged.models;
          applied.push({ id, label, added: merged.added, removed: merged.removed, count: fresh.length });
        }
        const backupDir = join(locations.dataDir, "backups");
        await mkdir(backupDir, { recursive: true, mode: 0o700 });
        const backupPath = join(backupDir, `config-${new Date().toISOString().replaceAll(/[-:.]/g, "")}.json`);
        await writeFile(backupPath, currentBytes, { mode: 0o600 });
        const temp = `${locations.config}.${process.pid}.tmp`;
        await writeFile(temp, `${JSON.stringify(current, null, 2)}\n`, { mode: 0o600 });
        await replaceFile(temp, locations.config);
      });
      const runtimeReloaded = await reloadPaseoConfig();
      for (const item of applied) {
        await recordResult({
          providerId: item.id,
          label: item.label,
          status: item.added < 0 ? "failed" : "updated",
          message: item.added < 0 ? "Provider 配置已变化，未写入"
            : runtimeReloaded ? "模型目录已写入并重载" : "模型目录已写入，但运行时重载失败",
          added: Math.max(0, item.added), removed: item.removed, modelCount: item.count,
        });
      }
    }

    if (persisted.refresh?.id === runId) {
      await serialize(async () => {
        if (persisted.refresh?.id !== runId) return;
        persisted.refresh.running = false;
        persisted.refresh.finishedAt = new Date().toISOString();
        await save();
      });
      await publish();
    }
  }

  return {
    async snapshot(hours: 24 | 168) { return getSnapshot(hours); },
    async startRefresh() {
      await ensureLoaded();
      if (running || starting) return { accepted: false, runId: persisted.refresh?.id ?? null };
      starting = true;
      try {
        const config = await readConfig(locations.config);
        if (!quotaRefresh) {
          quotaRefresh = refreshQuotas(config, true).catch(() => {}).finally(() => { quotaRefresh = null; });
        }
        const now = new Date().toISOString();
        const runId = randomUUID();
        await serialize(async () => {
          persisted.refresh = {
            id: runId,
            running: true,
            startedAt: now,
            finishedAt: null,
            results: Object.entries(config.agents?.providers ?? {}).map(([providerId, provider]) => ({
              providerId, label: provider.label ?? providerId, status: "pending", message: "等待查询", added: 0, removed: 0, modelCount: provider.models?.length ?? 0,
            })),
          };
          await save();
        });
        await publish();
        running = refresh().catch(async (error) => {
          await serialize(async () => {
            if (!persisted.refresh) return;
            persisted.refresh.running = false;
            persisted.refresh.finishedAt = new Date().toISOString();
            persisted.refresh.results = persisted.refresh.results.map((item) => item.status === "pending" ? { ...item, status: "failed", message: "刷新任务异常结束" } : item);
            await save();
          });
          await publish();
          console.error("Provider model refresh failed", error instanceof Error ? `${error.name}: ${error.message}` : "unknown error");
        }).finally(() => { running = null; });
        return { accepted: true, runId };
      } finally {
        starting = false;
      }
    },
    subscribe(listener: (snapshot: CatalogSnapshot) => void, hours: 24 | 168) {
      listeners.set(listener, hours);
      return () => { listeners.delete(listener); };
    },
    async recordTurn(input: { key: string; providerId: string; model: string | null; outcome: string; failure: string | null; at: number }) {
      await ensureLoaded();
      const changed = await serialize(async () => {
        if (persisted.turns.some((turn) => turn.key === input.key)) return false;
        const failureCategory = input.outcome === "failed" ? classifyProviderFailure(input.failure) : null;
        const kind: Turn["kind"] | null = input.outcome === "completed" ? "success" : failureCategory ? "provider_failure" : null;
        if (!kind) return false;
        persisted.turns.push({ key: input.key, providerId: input.providerId, model: input.model, kind, ...(failureCategory ? { failureCategory } : {}), at: input.at });
        const cutoff = input.at - RETENTION_MS;
        persisted.turns = persisted.turns.filter((turn) => turn.at >= cutoff).slice(-MAX_TURNS);
        persisted.recordedSince ??= new Date(input.at).toISOString();
        await save();
        return true;
      });
      if (changed) await publish();
    },
    dispose() { disposed = true; listeners.clear(); },
  };
}
