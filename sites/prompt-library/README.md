# Yanji Prompt Library

English | [中文](README.zh.md)

A standalone Chinese prompt workspace with 38 curated entries (26 from prompts.chat and Fabric, 1 user-provided Chinese original, and 11 prompts organized from user-provided images). Includes category and full-text search, favorites, read-only originals, Chinese adaptations, variable substitution, editing, custom prompts, and JSON backups. No DSH installation, account, or model API key is required.

## Development

Use native Node 24 and pnpm 11.7.0 in this directory:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The default local address is `http://127.0.0.1:4180`. Use `pnpm exec vite --host 127.0.0.1 --port 4181 --strictPort` if occupied. Run these commands from this directory, or use `pnpm --dir sites/prompt-library` from the repository root.

## Sources

Curated Chinese entries live in `src/prompts.ts`; pinned English originals and contributor names for the 26 GitHub-sourced entries live in `src/data/originals.json`. Adaptations add variables and task-specific constraints; they are not literal translations or claims of model-tested performance. Each GitHub-sourced entry links to its pinned revision, while user-provided originals are labeled as site-curated Chinese originals without an external source URL.

The prompts.chat prompt dataset uses CC0 1.0, distinct from its MIT-licensed website code. Fabric patterns use MIT. Complete notices ship in `public/THIRD-PARTY-NOTICES.txt`. Author avatars identify sources only, without implying endorsement. The Theo collection is adapted solely from seven user-provided images, rather than a verified X post. The images credit Theo (@theo) and @0xJackk and show December 24, 2026; their attribution and date have not been independently verified. No license or original-post URL was supplied. Each entry discloses these limits instead of claiming an open-source license.

Run `pnpm sources:sync` to regenerate snapshots and license notices from the revisions pinned in the script. Review source content and licenses before changing those revisions. Builds and runtime do not fetch GitHub content. Source avatars are committed static assets in `public/assets/`.

The Theo collection lives in `src/theo-prompts.ts` and `src/data/theo-steps.json`: one complete guide plus ten independently usable steps under Coding, searchable by Theo and filterable by the image source. Each accepts a repository path variable. The adaptation adds explicit resource limits and approval boundaries. Speedup figures are exploration targets, not measured results; view each entry's source tab for attribution and adaptation details.

## Checks And Deployment

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm preview
pnpm run deploy
```

`pnpm build` produces a static `dist/` directory including security headers (`public/_headers`). Relative Vite asset paths support subdirectory hosting. The site is published to Cloudflare Pages at [yanji-prompts.pages.dev](https://yanji-prompts.pages.dev/) via Wrangler direct upload (`wrangler.jsonc`), without Git auto-deployment. Always run `pnpm run deploy` (not bare `pnpm deploy`) after authenticating Wrangler.

## Data

Personal data stays in browser localStorage for the current origin. It is not uploaded or synchronized. Use JSON export/import before changing browser, domain, or port. Clearing site data removes favorites and edits. The original source snapshot remains read-only.

Imports validate version, prompts, duplicate IDs, overrides, and source URLs, with a 5 MB input limit. Favorites are merged; existing custom IDs are retained; imported overrides replace matching edits. Unreadable stored data is preserved for raw backup export. The site uses system fonts and bundled source avatars, without external font or analytics requests.
