# Agent Note: Media Desk creative workflow and Wiki integration

Status: implemented

English | [中文](2026-11-29-media-desk-file-completion-and-wiki.zh.md)

## Problem

Media Desk maintains three ways to finish text work: ordinary native file edits, structured native candidates accepted after a successful durable turn, and external Agent preparation/commit. Users edit one Notes file, but cancellation, retries and completion depend on which entry point produced it. The owning decisions are [native creation](../../implemented/architecture/2026-11-11-media-desk-native-agents.md), [native acceptance](../../implemented/architecture/2026-11-12-media-desk-native-acceptance.md) and [direct file edits](../../implemented/architecture/2026-11-21-media-desk-direct-file-edits.md).

[Store](../../../../plugins/dsh-media-desk/src/store.js) routes internal task-state updates through the same Notes journal as content saves. A read-only inspection on 2026-11-29 found 4 works and 1,337 receipts in the local desk, including 1,255 randomly keyed receipts. This is evidence of bookkeeping amplification, not a performance benchmark or proof that old records can be deleted.

A built-in HTML collector in Host and the external adapter duplicated webpage metadata and author-text ingestion. The effective `llm-wiki` skill already owns account/page reading and ingestion. Maintaining a second collection path splits records of source URLs and captured text across two systems and gives Media Desk responsibility for platform behavior.

The simplification must preserve current content, source evidence, required fixed originals, explicit recovery, media attempt ownership and supported external callers. Retire old intermediate versions and undo records under the history policy below. A file published before its receipt is accepted cannot simply become visible because a read path was shortened.

## Decision

The Media Desk plugin provides the primary creative workflow, with each stage connected to Wiki through the effective `llm-wiki` skill. Users register ideas, research, write, select styles and review their work in the desk; the corresponding content is saved in Wiki for later reuse. Existing files and source evidence must be preserved.

### Confirmed workflow

| Stage | Media Desk and Wiki integration |
|---|---|
| Register an idea | Save the idea in Wiki; for a link, directly ingest the available original text and source through `llm-wiki` and associate them with the idea, without requiring a knowledge article for every link. |
| Research and writing | Start research, writing and selected image production with one action in Media Desk, using Wiki materials through `llm-wiki` and saving results; ask only when essential positioning is missing. |
| Styles | Save newly extracted styles in Wiki for inspection, editing and selection; do not automatically change the global default or other works' styles. |
| Images and storyboards | Follow format, content and user requirements: articles emphasize covers and illustrations, while video scripts use storyboards as needed; do not impose the same count on every work. |
| Reviews | When the user clicks review or explicitly requests it, compare the original, edited draft and available feedback, save the analysis and propose rules; ordinary edits do not trigger reviews. |

Ideas, manuscripts, styles and reviews use the same current content in Wiki, so edits from the desk or an external editor can be continued from either. Media Desk manages work associations, workflow state and operations without keeping a second independently editable copy of current content. Fixed originals, source evidence and recovery history retain their distinct roles.

Reviews are saved directly in Wiki; new general writing rules extracted from a review are shown to the user and affect later works only after confirmation. A single edit must not automatically become a permanent preference.

When link ingestion fails, retain the registered idea, link and notes, explicitly report that ingestion is incomplete and why, and allow a retry or supplementary material. Saving a link alone does not count as successful ingestion.

Short-lived news can still be saved as ideas and creative sources; only knowledge worth retaining is organized into new or existing syntheses under `llm-wiki` rules. Works keep their format and identity; following Wiki writing workflows does not require an additional knowledge article.

One-click production adds no mandatory outline approval. Users may still request planning alone or text first; continuous production includes only the images selected for this run. Image counts and storyboard arrangements follow the content and explicit requirements, rather than a fixed count required for every format.

Writing and delivery self-checks resolve preference conflicts in this order: explicit requirements for the current request, applicable enabled writing rules, the work's selected style, personal voice, and general writing guidance. Factual and source constraints always apply; incompatible requirements at the same level require clarification from the user.

Completion follows actual saved results. Stopping or failure retains content already written; once the manuscript is saved, checked and registered as complete, later conversation or image failures do not prevent its delivery. Unfinished text remains a draft. Show text and image results separately; missing images can be generated individually without rerunning the whole work. Stop does not automatically roll back; restoring a version is a separate action.

History is limited to the current manuscript, the current production's fixed AI original and the manuscript preceding regeneration; remove global plugin undo while retaining save-failure and conflict recovery. The implementation uses the existing Store, native Sessions and Notes recovery services.

### Production mechanism

Use Notes as the current text owner and one explicit `begin → commit` workflow for managed production. Send one ordinary creative request to the associated Agent; planning and writing occur within that request. `commit` accepts verified file bytes independently of the eventual turn outcome. Ordinary edits remain direct file edits followed by validation. Delegate account and webpage tasks to the effective `llm-wiki` through the ordinary conversation.

New production uses file completion. Existing structured-stage code remains only for retained legacy candidates and their dependent recovery work; normal production, ingestion, style extraction and review do not start those stages.

### Ownership

| Owner | Responsibility |
|---|---|
| DSH | Session history, model/tool execution, approvals, native queue and turn cancellation. |
| Effective `llm-wiki` | Ingestion, source versions, deduplication, retrieval and knowledge organization under the selected Wiki's instructions, plus using and maintaining Wiki content throughout the creative workflow. |
| Wiki content files | Shared current content for ideas, manuscripts, styles and reviews; existing fixed originals, source evidence and recovery history retain their distinct roles. |
| Media Desk | The desk workflow for ideas, creation and reviews, plus work identity, content associations, style selection, images, storyboards, schedules and recorded metrics. |
| External Agent | Its own execution and file writes; it may use the same business adapter without a DSH Session. |

Conversation continuity requires its original DSH environment. Reading, editing and validating existing Notes does not require restoring that conversation. Keep the current read-only CLI and standalone adapter; do not replace a missing Session with a fabricated transcript or a hidden direct-model call.

### Skill design and on-demand loading

Use the bundled [media-desk](../../../../plugins/dsh-media-desk/skills/media-desk/SKILL.md) as the single creative workflow entry. The same Agent discovers and reads the skills and references needed for its current task, then executes through existing tools. A skill is not an independent background service, and entering ingestion, writing or image production does not automatically create another Agent. Keep discoverable skill descriptions so the desk and independent assistants use the same workflow.

| Instruction owner | Responsibility | Load when |
|---|---|---|
| `media-desk` | Work continuity, current task, content associations, preference priority, format, visual requirements, requested reviews and delivery checks. | Handling a Media Desk task or registered creative content through an independent assistant. |
| Effective `llm-wiki` | Source ingestion and deduplication, knowledge retrieval and verification, Wiki organization and saving. | Registering links, researching, adding sources, or saving ideas, styles, reviews or knowledge in Wiki. |
| `chinese-article-writer` or the user's selected writing skill | Argument, structure and Chinese prose under the work's format, evidence and confirmed preferences. | Following existing `llm-wiki` writing guidance for Chinese articles and substantive rewrites; local edits need not repeat whole-article research, and Media Desk preserves spoken-script formatting. |
| Global `image-generation` | Image channels, generation and editing, file delivery and visual inspection. | Images are selected for this production or a specific image needs editing; Media Desk supplies visual requirements and asset identities. |
| Plugin runtime and execution adapter | Registration, version checks, completion acceptance, rule activation, media tasks and history recovery. | A saved file needs completion registration, an operational state change or recovery through the relevant operation. |

Keep `media-desk/SKILL.md` limited to startup steps, task routing, essential preference/content protections and completion criteria. Start by reading the bound work, actual Wiki root, current content and selected preferences. Pass the work's bound root explicitly through existing `WIKI_PATH` or CLI arguments to subsequent skills instead of silently using another default Wiki. Resolve defaults only when unbound, and report missing directories or skills explicitly.

Reuse existing reference files rather than adding a skill per button. Each reference owns its task steps, inputs, results and failure handling, pointing to the effective `llm-wiki` entry without copying ingestion, platform access, source formats or knowledge-page rules.

| Reference | Workflow changes |
|---|---|
| `workbench.md` | Save ideas as shared content; immediately ingest links through `llm-wiki`, associate original paths, source URLs when available, capture dates and gaps, then read back desk registration. |
| `production.md` | Read this production's preferences, use `llm-wiki` research and writing guidance, save and self-check the current manuscript, then execute the format-appropriate media plan after completion acceptance. |
| `editing.md` | Edit the current manuscript locally while preserving identity and sources; ordinary edits neither append intermediate history nor trigger a review. |
| `learning.md` | Extract styles from selected originals; on requested review, compare the fixed AI original, current manuscript and feedback; save style cards and rule proposals for selection or activation. |
| `review.md` | Reuse plugin schedules and recorded metrics, saving review analysis in Wiki; scheduling still does not imply publication. |
| `runtime.md`, `plugin-adapter.md` | Own file formats, read/validation, registration and production completion operations; retire undo and legacy fetch instructions and document compatibility diagnostics. |
| `recovery.md` | Inspect retained manuscripts and actual recovery records, reusing existing bytes; the plugin manages retention and cleanup of current manuscripts, AI originals and previous manuscripts. |

Maintain `llm-wiki` independently, adding only general guidance for creative artifacts and source ingestion without mandatory synthesis pages. The selected Wiki's `SCHEMA.md` and navigation rules must permit the confirmed creative sources and Notes content. Keep Media Desk production state, enabled rules and history policy out of the general Wiki skill. Load Chinese writing guidance on demand through existing pointers instead of stacking general writing skills by default; selected style overrides general prose advice while evidence constraints remain in force.

Specifically update task routing and explicit-root guidance in the `llm-wiki` entry, and give source-only ingestion its own validation, logging and result steps in the maintenance reference. Capturing a repository link as a source does not automatically trigger full repository research, an entity page or an architecture diagram. The Wiki's `SCHEMA.md` applies short-lived-material restrictions and synthesis thresholds to the long-term knowledge layer, while allowing sources needed for explicit creative work and Notes artifacts such as ideas, styles and reviews. Preserve existing Raw integrity and factual-verification rules.

Media Desk maintains navigation and versions for ordinary work, style and review edits without appending each edit to the Wiki's root knowledge log. `llm-wiki` owns the relevant indexes and logs for Raw ingestion, knowledge synthesis and Wiki structure maintenance. Each modifies only its owned navigation region; when writing and knowledge updates occur in one request, record their actual results separately without duplicate bookkeeping.

The Agent reads and edits current content with file tools, checks identity, format and actual bytes through `media-desk read/validate`, registers new content through the existing business adapter, and accepts production through the file-completion operation. Read/validation remains read-only; valid formatting proves neither registration nor factual correctness. When the plugin schedules a shared image executor, the Agent must not generate the same plan again. Rule activation, fixed originals, previous manuscripts, history cleanup and retry deduplication are enforced by the runtime rather than entrusted to prompts.

Each task returns work identity, actual content/source paths, completion state and remaining gaps; source URLs, capture dates, excerpt ranges and check results stay in files for selective reading. Load only the current task and relevant pages, not the entire Wiki, every skill reference or full history. Retiring legacy stage orchestration also removes duplicate stage prompts, retaining one shared skill entry plus necessary work identity and runtime permission information.

Validate real entry points for successful/failed link ingestion, writing after Wiki retrieval, local edits, style saving followed by selection, requested reviews and rule confirmation, recovery from one failed image, and an explicitly bound Wiki root. Inspect actual loaded skills, file bytes, source associations and completion registration; mentioning a skill in a prompt is insufficient. The bundled `media-desk` is the maintained source; global installations are synchronized on release or linked to that source rather than maintained as a second workflow.

### Interface and assistant scope

Keep the Ideas, Content, Schedule, Review and Style navigation. Retain the assistant and manuscript layout in each work, with links to the bound Wiki file and sources beside the manuscript. Show covers, illustrations or storyboards according to format and the actual plan. Link cards distinguish idea storage from source ingestion; failed ingestion retains input and offers retry or additional material. Report text and image completion separately; saved drafts are not completed productions, and retrying a save does not rerun the model.

Name the global conversation Workbench assistant and each independent work conversation Work assistant with its title. Both use the same skills and Wiki content without merging chat history. The workbench assistant handles general queries, styles, rules and cross-work reviews; the work assistant handles this work's sources, research, writing, edits and media. Registered links are ingested in their work conversation. Style or general-rule learning started from a work carries explicit work and sample references, opens the workbench assistant and displays its origin. Starting a new conversation replaces only that scope's conversation and preserves files.

Users explicitly select saved styles, and a selection inside a work affects only that work. Metric entry and ordinary editing do not trigger reviews; explicit review saves analysis, and proposed rules require confirmation before activation. The manuscript versions entry shows the current manuscript, this production's AI original and the manuscript before regeneration, omitting unavailable versions; restoration changes only text. Removing workbench registration preserves Wiki files and explains that metrics may not be recoverable. Retire global undo while keeping contextual recovery for unresolved saves or external-edit conflicts.

### User operations

| Action | Proposed result |
|---|---|
| Register an idea or link | Save the idea in Wiki; ingest links directly through `llm-wiki`, preserve and associate sources with the idea, and show ingestion results in the desk. |
| Query or collect sources | Send the user's scope and purpose to the current work/global Agent, asking it to use `llm-wiki`; show the actual conversation and returned paths. |
| Produce | Continuously research, write and generate selected images from existing ideas, materials, styles and requirements, asking only for missing essential positioning. Record the content and preference versions; a repeated click while active returns the same attempt. |
| Extract a style | Read explicitly selected samples and save a style card for the user to select; do not automatically replace the default style. |
| Review | Save analysis and rule proposals when the user requests a review; new general rules take effect after confirmation. |
| Edit | Edit the current Notes file and validate it. No new production attempt or completion receipt is required. |
| Stop conversation | Apply native Stop: keep bytes already written. Independent image work may continue. |
| Cancel production | Invalidate the attempt, cancel its remaining media and owned text execution, remove its queued prompt, and retain the current manuscript. |
| Retry saving | Reuse the named file/result and receipt identity; never rerun model, image or Wiki work automatically. |
| Continue / regenerate | Continue uses an ordinary follow-up. Regenerate creates a new attempt after old owned execution has stopped. |
| Start a new conversation | Settle and invalidate owned production first, retain files and the old Session, then bind a new Session. |

Do not present chat admission as successful collection, valid formatting as factual correctness, or text completion as successful image generation. Reuse existing work and media status displays; no additional workflow dashboard is needed.

### One production record and one completion operation

Reuse `production.attemptId` as the completion request identity. Native dispatch records a separate prompt request ID for queue ownership. Retain work ID, language and trusted Notes association, starting version, frozen preference versions, format/image choices and optional native Session association. Retain each existing media identity and `renderId`. Version files reuse existing storage under the history retention policy; add no generic job registry or second current manuscript.

Keep the public `begin` and `commit` names. `register` continues to associate an existing Notes file with a work. Extend `commit` with an explicit file mode, `source: "file"`, using `requestId`, `expectedContent`, `plan` and `result.sources/ruleChecks`; file mode does not accept `result.article`. The existing `plan` carries structured production/media metadata, not a separately scheduled model stage.

For a new file-mode commit, read the registered path and verify the actual saved bytes, identity, bound language, active attempt and supplied hash. Verify again synchronously at durable state replacement. `expectedContent` describes the file after writing; the version captured by `begin` is a recovery baseline, not the expected final hash. Preserve path, format and caller-scope validation. Use the existing fixed-file and Store persistence facilities, narrowed to the required immutable references and completion metadata.

File mode never rewrites the manuscript or its frontmatter. The Agent writes the final title and sources before reading the hash; commit verifies their correspondence with `plan.title` and `result.sources` and rejects a mismatch. This prevents completion metadata from changing the very file version it claims to accept.

A completion receipt is keyed by attempt and file hash, with a payload hash covering sources, checks and plan. An exact retry returns its existing receipt before inspecting later edits; changed payload under the same key is rejected. Returning an old receipt never changes the current file or marks later bytes checked. New bytes may receive a new completion receipt, but the attempt's first fixed AI original stays unchanged.

At the first successful commit, retain the exact accepted manuscript as that attempt's fixed AI original. Bind rule self-checks to the accepted content hash and the frozen rule references. Later edits make those checks stale; formatting validation alone cannot renew them. A new production creates a new original. A production is bound to one language; a language/association change must not redirect its commit to another file.

The completion operation checks the model's report structure and its version binding, not whether the text is true, good or actually follows every rule. It cannot prove that a concurrently edited manuscript contains only AI-authored words. A failed final assistant response does not undo a successful commit; a stopped or failed request before commit leaves an editable but uncompleted draft.

Generate images only from a committed media plan, then preserve the existing durable media candidates, receipts and per-image retry behavior. Every attachment/retry validates attempt and render identity at final acceptance. Redrawing changes the affected `renderId`; completing revised text must not relaunch unchanged image work. Plan changes invalidate only the media they replace, and late old results cannot complete a newer attempt.

### Cancellation and Session continuity

An attempt token can reject a late business result; it cannot stop a native file write. Serialize dispatch and cancellation per work. Invalidate the attempt, await any in-flight dispatch, then remove only queued items with its request identity. For consumed input, establish that the currently running turn belongs to the attempt before cancelling and awaiting its Agent/tool work. Preserve unrelated user input. The existing [Session controller](../../../../upstream/packages/api/session-controller/src/commands.ts) has no atomic cancel-current-turn-by-request operation; retain the minimal actual-input association needed for cancellation and test dispatch/consumption races. Carrying forward `keepInbox: true` alone is insufficient.

If Stop retains a queued production request, it remains pending until continued or explicitly cancelled; a second active attempt must not be admitted. Do not cancel an unrelated later conversation turn just because the work still has images running. If native tool execution cannot be shown to have settled, do not start another writer to the same work.

Keep Session ID, DSH home, Wiki/Notes roots, workspace/preset checks and pending association records. Exclude the model-selection copy in [native-sessions](../../../../plugins/dsh-media-desk/src/native-sessions.js) from durable associations. Open responses derive the current model from DSH for compatibility; reopening an unchanged association does not rewrite its file. External callers own their process cancellation: Media Desk rejects stale commits but cannot promise to stop their direct file writes.

### Delegate the complete collection task

Reuse `POST /media-desk/chat` and its existing work/global Session selection. Queries and work research use the current appropriate assistant; requests that create styles or rule proposals use the existing global Session with work/sample references, preserving current work-assistant permissions. A collection request states the user's URLs or selected paths, scope, purpose and desired result, and asks the Agent to use the effective `llm-wiki`. Let that skill choose access tools, authentication handling, pagination, ingestion and deduplication. Do not embed platform routing, an ingestion recipe, a new capture stage, or an HTTP wrapper around the skill.

Open the corresponding assistant after dispatch and show admission separately from completion. Missing skill, login requirements, partial source access and interrupted collection are reported in the conversation; already saved Wiki sources remain saved. Query-only intent follows the effective Wiki query instructions and does not implicitly create a Media Desk work, style or metric.

For style extraction, the user must identify the author samples. An account URL alone does not select every post as a writing sample. Use original author text for style and allow Wiki syntheses for factual research. After access through `llm-wiki`, reuse style saving but remove the automatic default-style switch after successful extraction; rule learning reuses the existing proposal operation. Keep saving a style, selecting it and confirming rules separate. These ordinary operations should not create native plan/article/style/rules stages or wait for successful turn end.

Reuse work `sources` entries: `title`, `reference`, `date`, `limitations`, plus the original `url` when available. `reference` may identify a source inside the bound Wiki. Carry this same list through style normalization, `add_style/update_style` allowed fields, retained SkillDesk/style validation, Notes serialization and exports; `sourceUrls` alone cannot describe Raw paths and completeness. A save-and-reload check must retain path, original URL and limitations. Do not create source IDs, an account registry, or a synchronization service.

New samples already preserved as immutable Wiki Raw should be referenced rather than copied into another editable Notes material. Keep existing pasted samples and `materialContent`, `sourceContent`, `sampleContent` readable. Those references use a different path/format and must not be repointed at Raw. Any optional migration into Wiki is a new capture that identifies the actual source of the imported text, not a rename that declares edited text immutable.

Do not append collected cumulative public counters to `add_metric`. It currently adds records, so repeated observations could inflate totals. Keep dated counters with Wiki source snapshots; any future integration of latest external metrics needs a separate decision about post identity and replacement semantics. Existing manually recorded metrics and account relationships remain supported.

### History retention and recovery

For each valid language and format manuscript, retain its current text, the current production's fixed AI original and the manuscript preceding regeneration. Ordinary edits do not append intermediate versions. Before regeneration starts, retain the actual current manuscript as the previous manuscript; replace the current AI original only after the first successful completion. Retain older versions only while referenced by reviews, rule evidence or unresolved recovery records; if reference lifetime cannot be established, keep them for inspection instead of deleting them. Language and format manuscripts remain valid content rather than expired history.

Remove global plugin undo, including its button, keyboard shortcut, toast actions, Agent tool declarations and generation of new undo records. Change schedules, statuses and style selections through ordinary operations; restore manuscript text from retained versions. Removing work registration preserves Wiki text and sources but no longer offers one-click undo; it does not promise restoration of metrics removed with that registration. Editor-local undo and DSH conversation history are outside this removal.

Save failures, unaccepted candidates, external-editor conflicts and media retry evidence are recovery records, not ordinary manuscript versions. Clean them only once outcomes are known and no references remain. Recovery baselines may follow current content without accumulating per-edit history. Restoring a manuscript is an explicit edit to current text; it does not roll back schedules, sources, image tasks or other works, and does not create a new AI original.

Before cleaning old data, verify a backup and compute retained references from current manuscripts, AI originals, previous manuscripts, valid languages/formats, review and rule sources, active production and pending recovery records. Remove only finished, unreferenced intermediate versions, undo data and temporary files; retain and report externally modified files or unresolved references. Manuscript history cleanup does not trim completion receipts, delete Wiki Raw or DSH history, or substitute directory names or file age for reference checks.

### State saves

First optimize only internal `nativeRequests` state changes that have no Notes/reference changes, files, explicit result key, undo, expected-content dependency or acceptance callback. Preserve writer ownership, serialization, durable-state conversion and state-diff merging. Persist these changes atomically without an empty Notes journal or random acceptance receipt. A generic `files.length === 0` shortcut is unsafe because some file validations and nested state merges are still required.

Keep the existing journal for operations that actually coordinate files and metadata, including compatibility writes, migration, version restoration and conflict resolution. Removing global undo must not prevent recovery of unfinished legacy undo writes. Do not remove final disk-byte validation in favor of `assertExpected` over hydrated state. Do not compact existing receipts by UUID shape or journal status; a published record may already have an accepted durable receipt.

Host `read` continues to import valid external edits, hide unaccepted legacy publication, discover rule files and synchronize navigation/derived skills, but no longer appends manuscript history for ordinary edits. Reuse `DeskReader` for explicitly read-only validation. Retain the current recovery baseline by reference and reuse the existing read flow without adding a watcher lifecycle.

### External callers and migration

The package adapter is a supported interface, including the [Superagent deployment](../../../../plugins/dsh-superagent-prototype/docs/006-deployment.md). Preserve plugin and standalone transports. New file-mode production shares the same core for native tools and external calls; native wrappers verify the actual associated Agent, while the existing standalone ownership checks still apply.

Keep old JSON `begin/commit` callers through a compatibility adapter. Their commit must still validate the version captured before writing and must not ignore `result.article`. Prepare its guarded file write and shared completion metadata within one Store acceptance, using only the existing `skill:<requestId>` receipt; do not split publication and completion into two accepted operations. New file mode only registers already written bytes and checks their post-write version. Document both forms and migrate all known callers before considering removal of the old form.

The public `capture` action and Host capture/style-extraction routes cannot silently change from returning fetched content to merely queuing a chat. Retiring fetch behavior is itself a breaking interface change: update first-party UI, CLI help, skill references and consumers together and document the change at that release. Keep an explicit unsupported-action diagnostic directing callers to their own `llm-wiki` or the existing chat API; this is a migration aid, not behavior compatibility. No standalone Wiki executor is added.

Before state conversion, stop admission, settle active writers and verify a backup containing state, Session associations, Notes/history, pending candidates and journals. Keep existing IDs, required original references and receipt identities; resolve or preserve pending legacy undo writes before removing the undo stack and unreferenced data. Retain legacy results under the history policy. Mark unfinished execution without recoverable candidates as interrupted; preserve the original status and validation context of retained save failures. Stopping old scheduling must not make its candidates ineligible for recovery. Neither class is silently replayed or treated as a new completed attempt.

Removing global undo is a breaking interface change. Update first-party callers, shortcuts, tools, CLI help and user documentation together. Legacy undo requests must explicitly report that the operation is unsupported, never pretend to succeed or fall back to whole-store rollback. Reading legacy files and recovering pending writes does not require accepting new undo requests.

Accepting a legacy `undoOf` candidate still requires its matching `notesUndo` entry. Keep that entry and its referenced undo/history files until the candidate is accepted or explicitly resolved; retaining only its journal is insufficient. Recovering an ordinary legacy save must not recreate an available everyday undo stack from its `undoEntry`. Compatibility data serves unfinished recovery without reopening undo entry points.

Retain legacy candidate recovery until each candidate has a verified accepted receipt, remains explicitly recoverable, or is resolved by the user. Task-owned candidates still require their original validation; adopting retained bytes under the new model is a new explicit edit/commit. Delete legacy execution code only after no supported live request needs it. Recovery compatibility may outlive the producer; do not call that temporary reader a second active workflow.

If rollback is needed after new writes, stop writers and retain the new Notes and Session evidence before restoring the verified backup. Do not assume an older binary understands the new completion records, and do not restore the entire Wiki over later user work.

### Implementation boundaries

`Store` persists internal native request changes without empty content journals. Notes history cleanup verifies its first backup, retains referenced evidence and unresolved recovery, and retires new global undo operations. The built-in HTML collector is removed; the image downloader retains its independent public-URL protections. The global `media-desk` skill entry points to the bundled source, and the effective local `llm-wiki` permits source-only ingestion and creative Notes content.

The three earlier architecture notes remain active for Session ownership, legacy candidate acceptance, recovery and direct-edit rationale. This decision supersedes their new-production and collection choices without removing those protections. The implementation is local source work; it does not publish a package, update daily profiles or migrate daily work data.

## Alternatives considered

**Rollback all edits on Stop.** Native file tools and external editors publish immediately. Reliable rollback would require isolating all writers and could erase concurrent user edits. Keep Stop and explicit version recovery separate.

**Keep successful turn-end acceptance and merely delete checks.** This leaves the same promise with weaker evidence. Explicit file completion instead gives up whole-turn atomic acceptance openly and removes stage orchestration for new production.

**Give Media Desk a universal collection service.** It duplicates the effective Wiki skill and adds backend selection, retry and source synchronization. The existing chat entry can express the user's complete request.

**Remove all journals, receipts and external support.** File/metadata saves, paid media and deployed external callers still require them. Narrow their use instead; a repository search with no static caller does not remove a public compatibility obligation.

**Make every read pure and replace hydration with a watcher.** This adds lifecycle and scheduling work and risks exposing unaccepted candidates. The existing read flow can stop accumulating intermediate history while still importing external edits, without another watcher.

**Keep every edit and global undo.** This supports finer rollback but requires continuous snapshots and inverse operations across objects. Keep current manuscripts, AI originals and previous manuscripts, accepting the loss of arbitrary intermediate edits and one-click registration undo.

## Verification

The following contracts define the regression scope. Deterministic native-runtime tests use the real DSH Loader, Sessions, skills and filesystem tools with a controlled model provider; they do not establish external model or paid image-service quality.

1. Internal task status changes persist across restart without new empty Notes journals or random save receipts. Actual saves still reject disk changes at publication/acceptance, including writes through an already open editor handle.
2. Produce dispatches one ordinary creative request. File-mode commit accepts the exact saved version, rejects stale/cancelled/wrong-language requests, and does not require successful turn end. Ordinary edits remain visible after Stop and need no commit.
3. Repeated identical commits return the original receipt without touching later edits. Checks remain tied to their content/rule versions; first originals survive further edits, completion retries and language selection.
4. Regeneration/new conversation waits for owned execution, removes only owned queued prompts and preserves unrelated input. Old text/media completions cannot finish a new attempt; unchanged images are not generated again.
5. Ideas registered in Media Desk are saved in Wiki; registering a link directly ingests and associates its source through the effective `llm-wiki`, with results shown in the desk. Failed ingestion retains the idea, link and notes, clearly reports gaps, and allows retries or supplementary material. Saving a link alone is not success, and public cumulative metrics are not appended.
6. Selected original author samples feed style extraction; Wiki synthesis prose does not substitute for them. Existing pasted/Notes samples still load after upgrade, and new Raw references do not create duplicate editable originals.
7. Old JSON commits, standalone transport, accepted receipts, pending candidate recovery and valid language/format files retain their documented behavior. Global undo entry points retire, but pending legacy writes remain recoverable. Migration and rollback preserve later user evidence and never replay uncertain external effects.
8. Run the affected tests, then plugin typecheck/build/test before code delivery; validate real DSH interactions with `ego-browser` and record actual-model and external-service coverage separately from deterministic checks.
9. Complete an idea-to-work workflow from Media Desk: writing can use the ingested sources; ideas, manuscripts, styles and reviews share their current content between Wiki and the desk; images and storyboards are associated with their work. Reviews are saved directly, and new general rules affect later works only after user confirmation.
10. Registering short-lived news preserves sources without forcing a synthesis page; extracting a style does not change default or other works' selections; ordinary edits do not trigger reviews. One-click production requires no outline approval, and articles/scripts arrange images and storyboards according to content and user requirements.
11. Writing and self-checks apply the explicit preference priority; registered completed manuscripts remain valid after later conversation or image failures. Unfinished drafts and missing images are shown separately, and generating missing images does not regenerate the manuscript.
12. Ordinary edits do not accumulate history; regeneration retains the previous manuscript and current AI original. Older versions referenced by reviews, rule evidence or recovery records remain readable. Cleanup refuses valid language/format files, externally modified files and unresolved references, and remains recoverable after failure and restart.
13. Global undo buttons, shortcuts, toasts and Agent operations are removed, and legacy requests fail explicitly. Schedules and statuses remain directly editable, retained versions can restore manuscripts, and removing work registration preserves Wiki content. Pre-cleanup backups are verifiable, and status-only updates produce no new content journals.

The main regression owners are `native-file-edits`, `notes-storage`, `notes-recovery`, `write-ownership`, `final-recovery`, `recovery-regressions`, `produce-completion`, `skill-desk`, `notes-migration` and `host` tests in the plugin. Retain only still-supported recovery scenarios from `notes-undo` tests, and add retained-version and undo-retirement checks; removed behavior is no longer tested as supported. Retain disk races and migration evidence.

Local verification on 2026-11-29 includes the plugin typecheck/build, a full 264-test regression run, and subsequent focused tests for cancellation, retained evidence, media retry and association persistence. `native-file-production` exercises skill loading, source-only capture, saved-file acceptance despite final reply failure, continued drafts, explicit style/review tasks and owned cancellation. `file-completion` covers exact bytes, stale and cancelled attempts, receipt recovery, fixed originals and independent media failures. History tests preserve cited and externally modified snapshots, saved languages and pending legacy undo recovery.

The isolated real DSH client was restarted and hard-refreshed through `ego-browser`. Workbench/work assistant scopes, full-width article layout, fixed-original preview and restoration, and a 900-pixel dark layout were inspected. The new production flow has not been run against an external language model or paid image service; the isolated shell has no available credential for the configured default provider. Windows and Linux were not exercised.

Using DSH's fixed four-characters-per-token heuristic, the plugin's first-turn contribution changes from approximately 2,355 tokens (1,487 tools + 868 context) to 2,734 (1,779 + 955). This measures the plugin schemas and injected skill/context against HEAD, not an entire model request or exact provider tokenization. The added completion tool preserves the legacy recovery tool; task details remain in deferred skill references.

## Consequences

Users can no longer recover arbitrary intermediate edits, every past production or undo work registration removal with one action. Verified backups support migration rollback rather than a new everyday history system; manuscript restoration does not recover deleted registration metrics. Unresolved references keep older files, so the physical file count is not guaranteed to be exactly three per work.

Managed text production loses the guarantee that nothing becomes current until the entire native turn succeeds. Partial text is visible immediately, and explicit successful completion remains valid if later conversation fails. UI wording and recovery documentation must make this distinction clear.

Starting images only after text completion removes plan-stage parallelism and can increase total latency. It gives one clear point for accepting the media plan and avoids a replacement plan scheduler; retain this trade-off unless measured usage justifies a separate change.

Cooperative ownership and final hash checks do not create a transaction with arbitrary external editors. Cancellation cannot revoke unrelated tools' filesystem authority, and a committed receipt describes a historical version if the file changes afterward. Power-loss durability, shared writes across machines and exactly-once external billing remain outside the guarantee.

Legacy recovery limits immediate deletion. The initial implementation should be judged by fewer active completion paths and no duplicate collection engine, not by removing every historical field. Wiki availability and the Agent's correct interpretation of selected samples still require end-to-end verification.
