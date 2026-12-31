# 言集提示词库

[English](README.md) | 中文

独立运行的中文提示词网站，内置 38 条精选提示词（26 条来自 prompts.chat 与 Fabric，1 条为用户提供的中文原创，11 条据用户提供图片整理）。支持分类、全文搜索、收藏、原文查看、中文改编、变量填写、编辑、自建条目及 JSON 备份。不依赖 DSH，也不需要模型 API 密钥。

## 本地运行

使用 Windows 原生 Node 24 和 pnpm 11.7.0，在本目录执行：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

默认地址为 `http://127.0.0.1:4180`。端口占用时使用 `pnpm exec vite --host 127.0.0.1 --port 4181 --strictPort`。在本目录运行命令，或在根目录使用 `pnpm --dir sites/prompt-library` 调用。

## 数据与出处

`src/prompts.ts` 维护中文精选条目、标签及场景；`src/data/originals.json` 保存 26 条 GitHub 开源条目固定提交的原始英文内容及贡献者。中文改编版本增加变量、输出格式和场景约束，不是逐字翻译，也不宣称经过模型效果测试。开源条目保留原始条目名与固定提交链接；用户提供的中文原创条目无外部链接，单独标明“用户提供”与“站内原创”。

prompts.chat 的提示词数据采用 CC0 1.0；其网站代码的 MIT 许可不适用于提示词数据。Fabric patterns 采用 MIT；完整许可随 `public/THIRD-PARTY-NOTICES.txt` 发布。来源作者头像仅用于标识来源，不暗示作者认可本网站。Theo 系列仅根据用户提供的七页图片整理，不作为已核验的 X 原帖。图片署名 Theo（@theo）与 @0xJackk，标注日期为 2026 年 12 月 24 日；署名和日期未独立核验，未提供原帖链接或内容许可。条目明确披露这些限制，不将其标为开源许可。

运行 `pnpm sources:sync` 可按脚本中固定的 GitHub 提交重新生成快照和许可说明，不会自动跟随 main。更新来源时先审核许可和内容，再修改固定提交并重新生成快照。构建及站点运行不需要 GitHub 网络连接。

作者头像作为 `public/assets/` 下的本地静态资源提交，不是每次构建的依赖。

Theo 系列由 `src/theo-prompts.ts` 与 `src/data/theo-steps.json` 维护，包含 1 条完整指南和 10 条可单独使用的分步提示词，归入编程分类，支持搜索 Theo 和按“图片整理”来源筛选。每条均可填写仓库路径；整理版补充资源边界及审批要求。提速倍数为探索目标，并非实测结果；署名与整理说明可在每条的来源面板查看。

## 检查与部署

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm preview
pnpm run deploy
```

构建结果为 `dist/`，包含静态资源与安全响应头配置（`public/_headers`）。Vite 使用相对资源路径，支持部署到子目录。站点通过 Wrangler 直接上传部署到 Cloudflare Pages 的 [yanji-prompts.pages.dev](https://yanji-prompts.pages.dev/)（`wrangler.jsonc` 固定项目名与构建目录），未关联 Git 自动部署。更新正式站点请使用 `pnpm run deploy`（勿直接写 `pnpm deploy`）。

## 数据与限制

个人数据仅保存在当前源地址下的浏览器 localStorage，不上传服务器，不跨设备同步。更换端口、域名或浏览器不会自动迁移；使用 JSON 导出和导入备份。清除网站数据会删除本地收藏和修改。原文是只读快照；编辑和保存副本不会改动它。

导入会校验版本、条目、重复 ID、修改内容与来源 URL，拒绝超过 5 MB 的文件。导入采用合并策略：收藏合并、同 ID 个人条目保留现有版本、同 ID 编辑采用导入版本。损坏的旧数据不会被自动覆盖，可先导出原始备份。默认使用本机字体和本地来源头像，不加载外部字体或统计脚本。
