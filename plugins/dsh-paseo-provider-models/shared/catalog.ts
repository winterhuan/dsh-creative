import { defineRpc, defineSubscription } from "@getpaseo/plugin";
import { z } from "zod";

const model = z.object({
  id: z.string(), label: z.string(), isDefault: z.boolean(),
  thinkingOptions: z.array(z.object({ id: z.string(), label: z.string(), isDefault: z.boolean().optional() })).optional(),
});
const result = z.object({
  providerId: z.string(),
  label: z.string(),
  status: z.enum(["pending", "updated", "failed", "skipped"]),
  message: z.string(),
  added: z.number().int().nonnegative(),
  removed: z.number().int().nonnegative(),
  modelCount: z.number().int().nonnegative(),
});
const quota = z.object({
  status: z.enum(["available", "unsupported", "error"]),
  remaining: z.number().nullable(),
  unit: z.string().nullable(),
  checkedAt: z.string().nullable(),
});
const provider = z.object({
  id: z.string(),
  label: z.string(),
  enabled: z.boolean(),
  models: z.array(model),
  result: result.nullable(),
  quota,
  availability: z.object({
    lastSuccessAt: z.string().nullable(),
    lastFailureAt: z.string().nullable(),
    lastFailureReason: z.string().nullable(),
    attempts: z.number().int().nonnegative(),
    successes: z.number().int().nonnegative(),
    failures: z.number().int().nonnegative(),
    successRate: z.number().min(0).max(1).nullable(),
  }),
});

export const catalogSnapshotSchema = z.object({
  providers: z.array(provider),
  refresh: z.object({
    id: z.string(),
    running: z.boolean(),
    startedAt: z.string(),
    finishedAt: z.string().nullable(),
    results: z.array(result),
  }).nullable(),
  recordedSince: z.string().nullable(),
});

export type CatalogSnapshot = z.infer<typeof catalogSnapshotSchema>;

export const catalogSnapshotRpc = defineRpc({
  name: "provider-model-catalog.snapshot",
  input: z.object({ hours: z.union([z.literal(24), z.literal(168)]) }),
  output: catalogSnapshotSchema,
});

export const refreshCatalogRpc = defineRpc({
  name: "provider-model-catalog.refresh",
  input: z.object({}),
  output: z.object({ accepted: z.boolean(), runId: z.string().nullable() }),
});

export const catalogUpdates = defineSubscription({
  name: "provider-model-catalog.updates",
  input: z.object({ hostId: z.string().min(1), hours: z.union([z.literal(24), z.literal(168)]) }),
  event: catalogSnapshotSchema,
});
