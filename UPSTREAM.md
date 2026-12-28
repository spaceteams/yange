# Upstream maintenance

Yange owns the workflows Spaceteams ships. Review [pstack](https://github.com/cursor/plugins/tree/main/pstack) for ideas and fixes. The weekly report reads upstream history and leaves this checkout unchanged.

## Change a Yange skill

Edit `skills/<directory>/SKILL.md` and its resources directly. For a new skill, include `agents/openai.yaml` with explicit invocation and add the directory name to [yange-skills.json](./yange-skills.json) in sorted order. To retire a skill, remove its directory and catalog entry. Check callers, help text, links and behavior tests in either case. For example, [the runtime contract test](./tests/codex-runtime-references.test.mjs) lists skills that coordinate other agents.

Run `node scripts/validate-plugin.mjs` and the affected tests. Local changes need no upstream decision. Keep the import lock, compatibility report and historical coverage intact.

## Pick changes from the weekly report

1. Open the private **Yange pstack review** page from the Paradev run. Select a file in the index. Switch between **Split** and **Unified** to compare the file with the commit's first parent. Choose **Collapse all** to scan just the recommendations and decisions. Each heading links to the full upstream commit. The original mapping is a hint. A local file may have moved or been retired.
2. Every file starts on **Port**, even when the recommendation differs. Choose **Skip** to dismiss that exact edit or **Later** to leave it pending. A rename appears as a deletion and an addition. Inspect both sides together.
3. Click **Copy request** and paste it into a Yange chat. Narrow the request for a mixed file, for example, "Take only the reframe recipe." The page has no write access. Reloading discards unsubmitted choices.
4. Review the local diff before merging. Scheduled reviews use the decisions on Yange's default branch.

## Run the review locally

Run these commands from the repository root with Git and Node.js. Install the locked dependencies once for [Pierre Diffs](https://www.npmjs.com/package/@pierre/diffs). The HTML file includes both diff layouts and works offline. Binary files, unusually large patches and unsupported formats show a plain diff or a pointer to the full commit.

```bash
npm ci --ignore-scripts --no-audit --no-fund
review_dir=$(mktemp -d)
node scripts/review-upstream.mjs --html > "$review_dir/review.html"
echo "$review_dir/review.html"
```

Omit `--html` for JSON. The command reads `cursor/plugins` main in a temporary bare clone and removes it on exit. It follows first parents and shows the changes introduced into main under `pstack/`. It reports a merged branch once at its merge commit. An unrelated plugin change produces no entry.

For repeated inspection, keep a temporary clone outside Yange. Use the full report head to replay the range with today's decisions. The clone's HEAD must include the lock and the requested head on its first-parent history.

```bash
git clone --bare --filter=blob:none --single-branch --branch main --no-tags \
  https://github.com/cursor/plugins "$review_dir/plugins"
node scripts/review-upstream.mjs --repo "$review_dir/plugins"
```

Pass `--head <full-sha>` to pin the range. The [Paradev prompt](./automations/pstack-review/prompt.md) adds recommendations through `--notes <file>`. A local run without notes still includes every pending file and the picker.

## Port a selection

1. Rerun the review against current main. Check that each selected commit and path is still pending. Stop on unknown or stale selections. Never run an upstream script as part of the review.
2. Inspect the first-parent diff in the temporary clone. Set `commit` to the full upstream SHA and `file` to the exact path relative to `pstack/`.

   ```bash
   git -C "$review_dir/plugins" --literal-pathspecs diff --no-ext-diff --no-textconv \
     "$commit^1" "$commit" -- "pstack/$file"
   ```

3. Adapt the selected behavior to the current Yange files. Preserve local choices, licensing, Codex invocation syntax and authority boundaries. Check dependencies on earlier edits and other files. Leave blocked changes pending. An upstream deletion needs a separate local decision.
4. Test the change. Record successful ports and explicit skips in [upstream-decisions.json](./upstream-decisions.json) with the code. Each row closes one **commit and path** pair. Explain any omissions from a partial port in the reason. If you still want to review the remainder later, leave the row out.
5. Rerun the review. Only the chosen entries should disappear. Run `npm test` with the [development prerequisites](./README.md#develop-and-verify) before release.

For example, a maintainer who declines a version bump could append this row to the JSON array.

```json
{
  "commit": "aa9d1dfec8a1e0a24e6cd71fb4f85d8ce66e75cb",
  "path": "plugin.json",
  "decision": "skipped",
  "reason": "Yange versions its Codex plugin independently."
}
```

Use `ported` for a completed adaptation. Remove a row to reopen the change. Later edits to the same path have different commits and appear automatically. Unknown or duplicate rows stop the review. Fix the entry or investigate rewritten upstream history before continuing. Never advance the source lock to clear the queue.

## Maintain the Paradev schedule

The local Codex automation runs on Mondays at 09:00 Europe/Berlin. The host must be available. Each run starts a fresh Yange project workspace and publishes a new private page. Check `paradev automations list` before creating a schedule to avoid duplicate reviews. Installing Yange does not schedule anything.

To set up a new host, find Yange with `paradev projects list`. Set `project` to its ID and run this command once.

```bash
paradev automations create --name 'Yange pstack review' \
  --rrule 'FREQ=WEEKLY;BYDAY=MO;BYHOUR=9;BYMINUTE=0' \
  --timezone Europe/Berlin --project "$project" --agent codex \
  --prompt-file automations/pstack-review/prompt.md
```

Paradev stores a copy of the prompt. After editing it, replace that copy and verify a manual run with the automation ID from the list.

```bash
paradev automations prompt set "$id" --from-file automations/pstack-review/prompt.md
paradev automations get "$id"
paradev automations run "$id"
paradev automations logs "$id"
```

Each run extracts the review files from the Yange checkout's HEAD and installs the locked dependencies in a temporary directory. The run leaves the checkout untouched.

## Verify the original import

This repository derives from `pstack` in `https://github.com/cursor/plugins`. The locked source is version `0.15.49` at commit `4d5593ed7f5d978ab643800443aad3d8c131d289`.

The delivered repository contains only the modified Codex version. Do not push a raw upstream branch or snapshot commit. Do not keep an upstream remote in the delivered checkout.

### Provenance files

- [`NOTICE`](./NOTICE) records attribution and the source commit.
- [`upstream.lock.json`](./upstream.lock.json) records the 642 source paths, sizes, and SHA-256 hashes.
- [`compatibility/pstack-map.json`](./compatibility/pstack-map.json) assigns each source path a Codex path, classification, invariant, and validation. Its `refresh.fromFiles` inventory and `refreshDecisions` ledger prove the completed refresh delta.
- [`compatibility/report.md`](./compatibility/report.md) is the generated human-readable report.

### Check the locked source

Use a temporary local source checkout. The import helper removes its own temporary clone when you pass a repository URL, and it never writes into the derived tree.

```bash
node scripts/import-upstream.mjs \
  --source https://github.com/cursor/plugins \
  --subdirectory pstack \
  --commit 4d5593ed7f5d978ab643800443aad3d8c131d289 \
  --verify-lock \
  --dry-run
```

The command must report `Verified 642 files`.

## Replace the entire baseline

Reserve this procedure for a deliberate full migration. First resolve pending changes through the proposed baseline. Archive the old decision ledger with its baseline and start a new empty ledger for the new lock. Update the snapshot tests and historical coverage in the same migration. Weekly reviews leave this baseline alone.

1. Clone the source repository into a temporary directory and check out the exact candidate commit.
2. Point `scripts/generate-compatibility-report.mjs --upstream-dir` at the candidate `pstack` directory.
3. Review every added, changed, deleted, or renamed path. Record a `refreshDisposition` in `compatibility/pstack-map.json` before adapting code. The completed refresh also records the prior inventory in `refresh.fromFiles` and one matching `refreshDecisions` row per source delta.
4. Port behavior into the Codex tree. Do not copy host-specific installation or runtime claims.
5. Update the source metadata and hashes in `upstream.lock.json` only after review.
6. Regenerate `compatibility/report.md` and run the full release checks.
7. Delete the temporary source checkout. Confirm that the delivered repository has no upstream remote or raw source branch.

To inspect a candidate without changing the committed report, run:

```bash
node scripts/generate-compatibility-report.mjs \
  --check \
  --upstream-dir /absolute/path/to/temporary/plugins/pstack
```

The command exits with blocking findings until every source delta has an explicit disposition. The import helper refuses to overwrite an existing output directory, and the inventory rejects symlinks.

### Regenerate the report

After the lock and compatibility map agree, run:

```bash
node scripts/generate-compatibility-report.mjs
node scripts/generate-compatibility-report.mjs --check
node --test tests/upstream-provenance.test.mjs tests/compatibility-map.test.mjs
```

Review the generated diff. A complete report accounts for every locked path and has no unresolved source delta.
