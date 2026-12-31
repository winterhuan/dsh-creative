import steps from "./data/theo-steps.json" with { type: "json" };
import type { Prompt } from "./types.ts";

export const theoSourceNote =
  "据用户提供的七页中文图片整理；图片署名 Theo（@theo），整理署名 @0xJackk，标注日期 2026-12-24。未提供原帖链接，未独立核验作者、日期或传播数据；图片未注明内容许可。以下为适配变量、资源边界与审批要求的整理版，并非逐字原文。10 倍与 CI 2–4 倍均为探索目标，不是实测结果。";

const rules = [
  "在仓库 {{仓库路径}} 中开展工作。先阅读仓库约定，并保留现有未提交改动。",
  "",
  "共同规则：",
  "- 在分支或独立 worktree 工作，每项独立收益创建小 PR，不直接推送 main。",
  "- 先建立可复现基线，再验证改动；报告测量条件、前后数字、收益及高／中／低风险。没有数据时明确说明限制。",
  "- 删除代码、测试或数据，关闭 PR／Issue，以及涉及计费、认证或迁移的操作，先展示具体方案，等待我批准。",
  "- 并行工作受机器 CPU、RAM、服务限额和仓库规则约束；资源不足时降低并发。",
  "- 任何倍数都是探索目标，不保证达到；不得通过弱化正确性或掩盖失败来达标。",
].join("\n");

function entry(
  id: string,
  title: string,
  description: string,
  task: string,
  tags: string[],
  sourceKey: string,
): Prompt {
  return {
    id: "code-theo-" + id,
    sourceKey,
    title,
    category: "coding",
    description,
    text: rules + "\n\n" + task,
    tags: ["Theo 代码库提速", ...tags],
    sourceName: "图片整理",
    sourceHref: null,
    license: "图片未注明许可",
    sourceAttribution: "Theo（@theo）；图片整理署名 @0xJackk",
    sourceNote: theoSourceNote,
  };
}

export const theoPrompts: Prompt[] = [
  entry(
    "master",
    "Theo 代码库提速：完整执行指南",
    "依次执行十步审计与优化，用测量、独立复核和小 PR 交付改进。",
    "按下面顺序执行十个步骤。每步完成后记录结果和待批准事项，再推进可独立开展的后续步骤。受阻时报告具体原因，不假称完成。\n\n" +
      steps
        .map(
          (step, index) =>
            String(index + 1).padStart(2, "0") +
            " " +
            step.title +
            "\n" +
            step.task,
        )
        .join("\n\n") +
      "\n\n最后汇总：每个 PR、标记、测量前后收益、风险、覆盖范围及所有等待我批准的事项。",
    ["完整指南", "性能优化", "工作流"],
    "Theo 代码库提速手册 · 第 7 页总提示词，结合第 1–6 页整理",
  ),
  ...steps.map((step, index) =>
    entry(
      step.id,
      "Theo " + String(index + 1).padStart(2, "0") + " · " + step.title,
      step.description,
      step.task,
      step.tags,
      "Theo 代码库提速手册 · 步骤 " +
        String(index + 1).padStart(2, "0") +
        " · 第 " +
        (Math.floor(index / 2) + 2) +
        " 页",
    ),
  ),
];
