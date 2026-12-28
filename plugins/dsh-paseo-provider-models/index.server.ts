import type { PluginServerContext } from "@getpaseo/plugin/server";
import { createCatalogService } from "./server/catalog";
import { catalogSnapshotRpc, refreshCatalogRpc, catalogUpdates } from "./shared/catalog";

export default function contribute(server: PluginServerContext) {
  const catalog = createCatalogService();
  const turnModels = new Map<string, string | null>();
  server.addHook("agent.turn.before", async ({ agent, turnId }, context) => {
    if (!turnId) return;
    try {
      const result = await context.paseo.agents.ref(agent.id).refresh();
      turnModels.set(`${agent.id}:${turnId}`, result?.agent?.model ?? null);
      if (turnModels.size > 1_000) turnModels.delete(turnModels.keys().next().value!);
    } catch {
      turnModels.set(`${agent.id}:${turnId}`, null);
    }
  });
  server.handle(catalogSnapshotRpc, ({ hours }) => catalog.snapshot(hours));
  server.handle(refreshCatalogRpc, () => catalog.startRefresh());
  server.handle(catalogUpdates, (input, context) => {
    const stopListening = catalog.subscribe((snapshot) => { void context.push(snapshot).catch(() => {}); }, input.hours);
    void catalog.snapshot(input.hours).then((snapshot) => context.push(snapshot)).catch(() => {});
    const unsubscribe = () => { stopListening(); };
    context.signal.addEventListener("abort", unsubscribe, { once: true });
    return unsubscribe;
  });
  server.addHook("agent.turn.after", async ({ agent, turnId, outcome }, context) => {
    if (!turnId) return;
    const key = `${agent.id}:${turnId}`;
    let model = turnModels.get(key) ?? null;
    turnModels.delete(key);
    if (!model) {
      try {
        const result = await context.paseo.agents.ref(agent.id).refresh();
        model = result?.agent?.model ?? null;
      } catch {
        // Usage tracking must not interfere with an agent turn.
      }
    }
    await catalog.recordTurn({
      key,
      providerId: agent.provider,
      model,
      outcome: outcome.kind,
      failure: outcome.kind === "failed" ? outcome.error.message : null,
      at: Date.now(),
    });
  });
  return () => catalog.dispose();
}
