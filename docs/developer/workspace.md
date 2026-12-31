---
description: "Repository layout, submodule source map, build and isolated verification workflow, dependency policy, upstream copy tracking, and local troubleshooting."
---

# Workspace and developer reference

English | [中文](workspace.zh.md)

## Summary

Use this reference for parent and submodule ownership, root build commands, isolated DSH verification, DSH dependency pinning, copied upstream files, and recurring local environment pitfalls. Per-package runtime contracts live in each plugin README, service operations live in [ops/dsh-sre](../../ops/dsh-sre/README.md), and architectural rationales live in [Agent Notes](../../.agents/notes/README.md).

## Table of Contents

- [Submodules and source ownership](#source-map)
- [Build commands and development workflow](#commands)
- [Local DSH installation and isolated verification](#verification)
- [Dependency policy and upgrade checklist](#dependency-policy)
- [Upstream copies and local modifications](#upstream-copies)
- [Local troubleshooting](#troubleshooting)

-----

<a id="source-map"></a>
## Submodules and source ownership

Plugin source lives only in the independent GitHub repositories checked out under `plugins/`. The parent repository records pinned submodule commits in `.gitmodules` and never keeps a duplicate `packages/winterhuan/` tree.

| Submodule | Source directory (relative to submodule root) | Built install path |
|---|---|---|
| [oh-story-dsh](../../plugins/oh-story-dsh/README.md) | `packages/dsh-plugin`; vendored skills under `packages/knowledge` | `packages/dsh-plugin` (build first) |
| [dsh-study](../../plugins/dsh-study/README.md) | `src` (OpenMAIC) and `src/student` (textbooks and classrooms) | Submodule root |
| [dsh-project-default-mode](../../plugins/dsh-project-default-mode/README.md) | `packages/winterhuan/project-default-mode` | `packages/winterhuan/project-default-mode` |
| [dsh-client-ui-settings-model-options](../../plugins/dsh-client-ui-settings-model-options/README.md) | `packages/winterhuan/ui-settings-model-options` | `packages/winterhuan/ui-settings-model-options` |
| [dsh-skills-viewer](../../plugins/dsh-skills-viewer/README.md) | `packages/winterhuan/skill-viewer`, `packages/winterhuan/ui-skill-viewer` | `plugin` (bundles both packages) |
| [dsh-media-desk](../../plugins/dsh-media-desk/README.md) | `src`, `client` | Submodule root (includes prebuilt `dist/client.js`) |
| [dsh-shadow-mind](../../plugins/dsh-shadow-mind/README.md) | `src` (single package: review runtime, commands, preset) | Submodule root (prebuilt fixed Git release) |
| [dsh-superagent-prototype](../../plugins/dsh-superagent-prototype/README.md) | `src`, `prompts`, `docs` | Submodule root (research prototype, prebuilt Git release) |

```text
dsh-creative/
├── plugins/
├── phone/
├── sites/personal-blog/
├── ops/dsh-sre/
├── scripts/
├── tests/
├── docs/
├── .agents/
├── upstream/
├── .worktrees/market-site/
└── .gitmodules
```

`plugins/` holds 8 independent DSH plugin submodules, `phone/` holds the Gradle Android app, `sites/personal-blog/` holds the static blog, `ops/dsh-sre/` holds cross-platform service controllers, `scripts/` and `tests/` hold root dispatch and verification gates, `docs/` and `.agents/` hold cross-plugin documentation, skills, and Agent Notes, `upstream/` is the read-only DSH reference submodule, and `.worktrees/market-site/` is the local git-ignored `gh-pages` checkout.

Each plugin submodule maintains its own `package.json`, lockfile, and build toolchain; plugins with a nested `upstream/` maintain their own read-only reference. Commit and push inside the submodule first, then commit the updated submodule pointer in the parent repository. `.worktrees/market-site` is a local checkout of this repository's `gh-pages` branch holding `index.json` and `plugins.txt` for the [plugin market](https://winterhuan.github.io/dsh-creative/index.json).

The [personal blog](../../sites/personal-blog/README.md) uses its own dependencies and lockfile (`pnpm run blog:dev`, `blog:build`, `blog:check`). The [Student Android app](../../phone/README.md) uses Gradle inside `phone/` and keeps `phone/textbooks/`, `phone/evidence/`, and `phone/local.properties` local and git-ignored.

<a id="commands"></a>
## Build commands and development workflow

Use Node `24.22.3` (matching `^24.22.3 || >=26.13.1` for Study and DSH `0.4.0-rc.2`) and `pnpm 11.7.0`. Initialize a fresh checkout from the repository root:

```sh
git submodule update --init --recursive
pnpm install
pnpm run plugins:install
```

Run repository-wide checks from the root, or run the corresponding script inside a single submodule when only that plugin changed:

```sh
pnpm run typecheck
pnpm run build
pnpm test
pnpm run doc-sync
pnpm run hygiene
```

`plugins:install` runs `pnpm install --frozen-lockfile` in each plugin submodule. `doc-sync` runs 16 documentation and structure checks; `hygiene` checks client UI i18n, `unknown` casts, and exported JSDoc. Oh Story follows its own `pnpm verify` workflow and upstream doc rules (see [Creation subsystem](../subsystems/writer.md)). Superagent runs its own install, typecheck, build, test, and bilingual README checks while skipping parent UI-copy, cast, and JSDoc gates on its reference source. Cross-platform Linux verification follows the [Linux acceptance tutorial](linux-acceptance.md).

Select verification by changed scope instead of running every root gate for every commit. Start with the focused test or check that covers the behavior; when only one plugin changes, prefer its command from that submodule. Use root checks when the change crosses plugin boundaries or affects root-level tooling and contracts: `typecheck` for repository scripts and shared type relationships; `build` for build configuration, package exports, or client code; `test` for changed behavior or shared test contracts; `doc-sync` for documentation, Agent Notes, or skill metadata; and `hygiene` for client UI copy, casts, or exported JSDoc. Client behavior still requires isolated real-DSH verification. For broad cross-plugin changes or dependency upgrades, run the wider applicable sequence described below. Report checks run and not run, with any remaining risk.

<a id="verification"></a>
## Local DSH installation and isolated verification

Daily profiles (`web:3080`, `student:3082`, `superagent:3088`) install pinned remote Git releases and are operated through `dsh-sre` (see [ops/dsh-sre](../../ops/dsh-sre/README.md#independent-service-profiles)). Never overwrite a Git-installed plugin with a bare npm `plugin-update`.

Verify local edits in an isolated profile or with the repository's [verify skill](../../.agents/skills/verify/SKILL.md) before publishing. Build the target plugin, create or reuse a scratch profile, install its local build path, launch on an ephemeral port, and hard-refresh the browser:

```sh
cd plugins/oh-story-dsh
pnpm run build
dsh --profile creative-dev --from-default-profile web --dump-config > /dev/null
dsh plugin --profile creative-dev add "$PWD/packages/dsh-plugin"
dsh --profile creative-dev --host 127.0.0.1 --port 0 --no-open
```

For full isolation, set a temporary `DSH_HOME`, point `workspace-controller.config.documentsDirectory` to a scratch folder before opening the browser, and validate real client behavior with `ego-browser` (run `ego-browser skill` first). Skill Viewer builds into `plugins/dsh-skills-viewer/plugin/` so Host and Client install in one step.

<a id="dependency-policy"></a>
## Dependency policy and upgrade checklist

Pin DSH packages explicitly per plugin rather than using `*` or `latest`.

- Study, Shadow Mind, Project Default Mode, Model Options, Skill Viewer, Media Desk, and Superagent pin DSH `0.4.0-rc.2`, upstream tag `dsh-v0.4.0-rc.2`, `@deepseek-ai/cordis ~4.3.0`, `cordis-plugin-{group,include,loader} ~1.3.0`, and `@deepseek-ai/schemastery ~3.21.0`.
- Oh Story keeps its upstream pinned dependencies and declares DSH compatibility `>=0.3.0-rc.1 <0.3.1-0 || >=0.4.0-rc.2 <0.4.1-0`.
- The parent `pnpm-workspace.yaml` pins `micromark-util-types` to `2.0.3` so Markdown and GFM extensions share one `TokenTypeMap`.
- Whenever a package calls `ctx.remote.<namespace>`, add the owning DSH package to `devDependencies` and include `import type {} from '<package>/remote'`.

When upgrading DSH across plugins, update one plugin at a time: bump dependencies, lockfile, Typert patch, and nested `upstream/` tag; run typecheck, build, and tests; verify in an isolated real DSH browser session; update the parent tooling dependencies, root `upstream/` pointer, and the copied-file table below; then publish immutable tags and refresh `.worktrees/market-site/index.json` before updating daily profiles.

<a id="upstream-copies"></a>
## Upstream copies and local modifications

Build helpers, client test environments, and client ambient types copied from `dsh-v0.4.0-rc.2` live inside each plugin submodule (paths below follow Study's layout). Update this table whenever changing a file headed with `Copied from deepseek-harness`.

| Submodule file | Upstream source | Local modification |
|---|---|---|
| `scripts/tsdown.client.ts` | `packages/client/tsdown.client.ts` | Inlines `optionalStringArray` and `stripClientSuffix`; relative imports for platform, build env, and policy; `REPOSITORY_ROOT` resolves `new URL('..', import.meta.url)` |
| `scripts/modules/src/assets.ts` | `packages/client/modules/src/assets.ts` | Unchanged upstream module |
| `scripts/modules/src/chunks.ts` | `packages/client/modules/src/chunks.ts` | Unchanged upstream module |
| `scripts/client-build-environment.ts` | `scripts/client-build-environment.ts` | Removes `apps/web/dist/**/*` from `CLIENT_ARTIFACT_PATTERNS` |
| `scripts/bundle-input-isolation.ts` | `scripts/bundle-input-isolation.ts` | Version header only |
| `scripts/experimental-package-policy.ts` | `scripts/experimental-package-policy.ts` | Synced to rc.2 experimental list; version header only |
| `scripts/platform.ts`, `scripts/vitest-shared.ts`, `scripts/test-dom-environment.ts`, `types/client-build-environment/index.d.ts` | Matching upstream paths | Version header only |

Study also carries `patches/@deepseek-ai__dsh-typert-generator@0.4.0-rc.2.patch` for root-package Host/Client discovery. Root `tsconfig.base.json` drops `paths`, and submodule `tsconfig.base.client.json` points `typeRoots` at `./types`. Compare copies against upstream with `diff <(git -C plugins/dsh-study/upstream show HEAD:<path>) plugins/dsh-study/<path>`.

The retained local skills under `.agents/skills/` adapt upstream workflows to this repository by removing upstream-only commands (`pnpm run lint`), missing packages, and CI/PR-stack steps where needed. Parent verification scripts under `scripts/` (`verify-md-wrap.ts`, `verify-md-links.ts`, `verify-doc-refs.ts`, `verify-package-readme-*.ts`, `verify-client-ui-i18n.ts`, `verify-no-unknown-casts.ts`, `verify-export-jsdoc.ts`, `verify-concrete-terms.ts`, `verify-public-repository-links.ts`, `verify-repository-references.ts`, and `translation-pairing*.ts`) extend upstream checks across plugin submodules via `plugin-workspaces.ts`, excluding nested `upstream/`, generated `plugin/`, `archive/`, and reference-only trees.

<a id="troubleshooting"></a>
## Local troubleshooting

| Symptom | Resolution |
|---|---|
| Submodule directory is empty or root commands report uninitialized plugins | Run `git submodule update --init --recursive` and `pnpm run plugins:install` |
| Parent `git status` only shows a dirty submodule | Inspect status inside that submodule, commit and push there first, then update the parent pointer |
| `Cannot find module .../remote` | Add the owning DSH package to `devDependencies`, import `'<package>/remote'`, and run `build:host` |
| `ls` in shell scripts prints long-format columns | Use `command ls` or shell globs |
| `curl` to local DSH fails when `all_proxy` is a SOCKS URL | Pass `--noproxy '*'` for loopback/LAN requests; keep HTTP proxy URLs in `~/.dsh/.env` |
| Standalone Node probe to Jev returns HTTP 451 | Re-test with `node --use-env-proxy` (or `NODE_USE_ENV_PROXY=1`) and HTTP proxy `http://127.0.0.1:10808`; do not switch audit models based on an unproxied 451 |
| Market details cannot connect | Check the service process proxy settings in `~/.dsh/.env` and reachability of `raw.githubusercontent.com` |
