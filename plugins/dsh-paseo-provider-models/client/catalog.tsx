import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRpc, useSubscription, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { catalogSnapshotRpc, catalogUpdates, refreshCatalogRpc } from "../shared/catalog";

function clock(value: string | null): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function dateTime(value: string | null): string {
  if (!value) return "从未刷新";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function failureLabel(reason: string | null): string {
  return ({
    authentication: "认证失败",
    timeout: "请求超时",
    rate_limit: "限流或过载",
    server: "服务端错误",
    network: "网络错误",
  } as Record<string, string>)[reason ?? ""] ?? "Provider 错误";
}

function quotaLabel(quota: { status: "available" | "unsupported" | "error"; remaining: number | null; unit: string | null; checkedAt: string | null }): string {
  if (!quota.checkedAt) return "额度查询中";
  if (quota.status === "error") return "额度查询失败";
  if (quota.status !== "available" || quota.remaining === null) return "已处理";
  const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(quota.remaining);
  return quota.unit === "USD" ? `余额 $${amount}` : `余额 ${amount}${quota.unit ? ` ${quota.unit}` : ""}`;
}

export function ProviderCatalogScreen({ theme, layout, host }: PluginScreenProps) {
  const [hours, setHours] = useState<24 | 168>(24);
  const [search, setSearch] = useState("");
  const [failedOnly, setFailedOnly] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const fetchSnapshot = useRpc(catalogSnapshotRpc);
  const startRefresh = useRpc(refreshCatalogRpc);
  const queryKey = ["provider-model-catalog", host.id, hours] as const;
  const catalog = useQuery({
    queryKey,
    queryFn: () => fetchSnapshot({ hours }),
    refetchInterval: (query) => query.state.data?.refresh?.running ? 1_000 : false,
  });
  useSubscription(catalogUpdates, { hostId: host.id, hours }, (snapshot) => {
    queryClient.setQueryData(queryKey, snapshot);
  });
  const refresh = useMutation({
    mutationFn: () => startRefresh({}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["provider-model-catalog", host.id] }),
  });
  const snapshot = catalog.data;
  const styles = useMemo(() => ({
    screen: { flex: 1, backgroundColor: theme.colors.surface0 },
    content: { padding: layout.compact ? 14 : 24, gap: 14 },
    title: { color: theme.colors.foreground, fontSize: theme.fontSize?.["2xl"] ?? 22, fontWeight: "700" as const },
    subtitle: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
    summary: { color: theme.colors.foreground, fontSize: theme.fontSize?.sm ?? 12 },
    toolbar: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 10, flexWrap: "wrap" as const },
    refreshButton: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 6, backgroundColor: theme.colors.accent, opacity: refresh.isPending || snapshot?.refresh?.running ? 0.55 : 1 },
    refreshText: { color: theme.colors.accentForeground, fontSize: theme.fontSize?.sm ?? 12, fontWeight: "600" as const },
    control: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 5, paddingHorizontal: 10, paddingVertical: 8, color: theme.colors.foreground, minWidth: 190 },
    segmented: { flexDirection: "row" as const, alignItems: "center" as const, gap: 6 },
    segment: { borderWidth: 1, borderColor: theme.colors.border, borderRadius: 5, paddingHorizontal: 10, paddingVertical: 7 },
    segmentActive: { backgroundColor: theme.colors.surface2, borderColor: theme.colors.accent },
    segmentText: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
    segmentTextActive: { color: theme.colors.foreground, fontWeight: "600" as const },
    header: { flexDirection: "row" as const, alignItems: "center" as const, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
    row: { borderBottomWidth: 1, borderBottomColor: theme.colors.border, paddingVertical: 12, gap: 7 },
    rowTop: { flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "space-between" as const, gap: 10 },
    providerName: { color: theme.colors.foreground, fontWeight: "600" as const, flexShrink: 1 },
    detail: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
    state: { fontSize: theme.fontSize?.sm ?? 12, fontWeight: "600" as const },
    expanded: { backgroundColor: theme.colors.surface1, padding: 10, gap: 6, borderRadius: 4 },
    message: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
    model: { color: theme.colors.foreground, fontSize: theme.fontSize?.sm ?? 12, fontFamily: "monospace" },
    muted: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
  }), [theme, layout.compact, refresh.isPending, snapshot?.refresh?.running]);

  const enabledProviders = (snapshot?.providers ?? []).filter((provider) => provider.enabled);
  const enabledProviderIds = new Set(enabledProviders.map((provider) => provider.id));
  const providers = enabledProviders.filter((provider) => {
    const textMatch = `${provider.label} ${provider.id} ${provider.models.map((model) => model.id).join(" ")}`.toLowerCase().includes(search.toLowerCase());
    return textMatch && (!failedOnly || provider.result?.status === "failed");
  });
  const counts = snapshot?.refresh?.results.filter((item) => enabledProviderIds.has(item.providerId)).reduce((acc, item) => {
    acc[item.status] = (acc[item.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>) ?? {};
  const totalModels = enabledProviders.reduce((sum, provider) => sum + provider.models.length, 0);
  const isRunning = snapshot?.refresh?.running ?? false;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.toolbar}>
          <View style={{ gap: 4, flexShrink: 1 }}>
            <Text style={styles.title}>模型目录</Text>
            <Text style={styles.subtitle}>上次刷新：{dateTime(snapshot?.refresh?.finishedAt ?? null)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="刷新模型和额度"
            disabled={isRunning || refresh.isPending}
            style={styles.refreshButton}
            onPress={() => refresh.mutate()}
          >
            <Text style={styles.refreshText}>{isRunning ? "刷新中…" : "刷新模型和额度"}</Text>
          </Pressable>
        </View>

        <Text style={styles.summary}>
          {enabledProviders.length} 个 Provider · {totalModels} 个模型
          {snapshot?.refresh ? ` · 更新 ${counts.updated ?? 0} · 失败 ${counts.failed ?? 0} · 跳过 ${counts.skipped ?? 0}` : ""}
        </Text>

        <View style={styles.toolbar}>
          <TextInput
            accessibilityLabel="搜索 Provider 或模型"
            placeholder="搜索 Provider 或模型…"
            placeholderTextColor={theme.colors.foregroundMuted}
            value={search}
            onChangeText={setSearch}
            style={styles.control}
          />
          <View style={styles.segmented}>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: hours === 24 }} style={[styles.segment, hours === 24 && styles.segmentActive]} onPress={() => setHours(24)}>
              <Text style={[styles.segmentText, hours === 24 && styles.segmentTextActive]}>24 小时</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: hours === 168 }} style={[styles.segment, hours === 168 && styles.segmentActive]} onPress={() => setHours(168)}>
              <Text style={[styles.segmentText, hours === 168 && styles.segmentTextActive]}>7 天</Text>
            </Pressable>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: failedOnly }} style={[styles.segment, failedOnly && styles.segmentActive]} onPress={() => setFailedOnly(!failedOnly)}>
              <Text style={[styles.segmentText, failedOnly && styles.segmentTextActive]}>{failedOnly ? "✓ 仅失败" : "仅失败"}</Text>
            </Pressable>
          </View>
        </View>

        {snapshot?.recordedSince && <Text style={styles.subtitle}>可用性采样自 {dateTime(snapshot.recordedSince)}，只统计插件启用后观测到的调用。</Text>}
        {!snapshot?.recordedSince && <Text style={styles.subtitle}>可用性会从插件启用后开始统计；已有历史调用不会回填。</Text>}

        {!layout.compact && <View style={styles.header}>
          <Text style={[styles.detail, { flex: 1.1 }]}>Provider / 模型数</Text>
          <Text style={[styles.detail, { flex: 1 }]}>最近可用</Text>
          <Text style={[styles.detail, { flex: 1.2 }]}>近 {hours === 24 ? "24 小时" : "7 天"}</Text>
          <Text style={[styles.detail, { width: 74, textAlign: "right" }]}>目录</Text>
        </View>}

        {catalog.isLoading && <Text style={styles.muted}>正在读取 Provider…</Text>}
        {catalog.isError && <Text style={{ color: theme.colors.statusDanger }}>读取 Paseo 配置失败。检查插件日志后重试。</Text>}
        {!catalog.isLoading && providers.length === 0 && <Text style={styles.muted}>没有匹配的 Provider。</Text>}
        {providers.map((provider) => {
          const result = provider.result;
          const availability = provider.availability;
          const successColor = availability.failures ? theme.colors.statusWarning : theme.colors.statusSuccess;
          const statusColor = result?.status === "failed" ? theme.colors.statusDanger : result?.status === "updated" ? theme.colors.statusSuccess : theme.colors.foregroundMuted;
          const statusLabel = result ? ({ pending: "刷新中", updated: "已更新", failed: "刷新失败", skipped: "已跳过" } as const)[result.status] : "未刷新";
          const usageLine = availability.attempts
            ? `${availability.successes}/${availability.attempts} 成功 · ${Math.round((availability.successRate ?? 0) * 100)}%`
            : "暂无近期调用";
          return (
            <View key={provider.id} style={styles.row}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === provider.id }} style={styles.rowTop} onPress={() => setExpanded(expanded === provider.id ? null : provider.id)}>
                {layout.compact ? (
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.rowTop}>
                      <Text style={styles.providerName}>{provider.label}</Text>
                      <Text style={[styles.state, { color: statusColor }]}>{statusLabel}</Text>
                    </View>
                    <Text style={styles.detail}>{provider.models.length} 个模型 · 最近成功 {clock(availability.lastSuccessAt)} · {usageLine}</Text>
                    <Text style={styles.detail}>{quotaLabel(provider.quota)}</Text>
                  </View>
                ) : (
                  <>
                    <View style={{ flex: 1.1, gap: 3 }}>
                      <Text style={styles.providerName}>{provider.label}</Text>
                      <Text style={styles.detail}>{provider.models.length} 个模型</Text>
                      <Text style={styles.detail}>{quotaLabel(provider.quota)}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.detail, { color: availability.lastSuccessAt ? successColor : theme.colors.foregroundMuted }]}>
                        {availability.lastSuccessAt ? clock(availability.lastSuccessAt) : "—"}
                      </Text>
                      <Text style={styles.detail}>{availability.lastSuccessAt ? "最近成功调用" : "暂无成功记录"}</Text>
                    </View>
                    <Text style={[styles.detail, { flex: 1.2, color: availability.failures ? theme.colors.statusWarning : theme.colors.foregroundMuted }]}>{usageLine}</Text>
                    <Text style={[styles.state, { color: statusColor, width: 74, textAlign: "right" }]}>{statusLabel}</Text>
                  </>
                )}
              </Pressable>
              {expanded === provider.id && (
                <View style={styles.expanded}>
                  {result && <Text style={styles.message}>{result.message}{result.status === "updated" ? ` · 新增 ${result.added} · 移除 ${result.removed}` : ""}</Text>}
                  {availability.lastFailureAt && <Text style={styles.message}>最近失败：{failureLabel(availability.lastFailureReason)} {clock(availability.lastFailureAt)} · {availability.failures} 次</Text>}
                  {provider.quota.checkedAt && <Text style={styles.message}>{quotaLabel(provider.quota)} · 查询于 {dateTime(provider.quota.checkedAt)}</Text>}
                  {provider.models.length === 0 ? <Text style={styles.message}>当前没有模型目录。</Text> : provider.models.map((model) => (
                    <View key={model.id} style={{ gap: 2 }}>
                      <Text style={styles.model}>{model.id}{model.isDefault ? " · 默认模型" : ""}</Text>
                      <Text style={styles.detail}>思考级别：{model.thinkingOptions?.length
                        ? model.thinkingOptions.map((option) => `${option.label}${option.isDefault ? "（默认）" : ""}`).join(" · ")
                        : "未提供"}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}

        <Text style={styles.subtitle}>
          可用率以成功完成的 agent 回合和可识别的 provider 网络、认证、限流或服务端失败回合估算；其他 agent 错误不计入。
        </Text>
      </ScrollView>
    </View>
  );
}
