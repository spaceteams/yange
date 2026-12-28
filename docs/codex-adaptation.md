# Codex adaptation notes

This document explains how the upstream pstack workflows map to Codex. It describes the derivative behavior, not installation steps for the original host.

## Skill registration

The plugin manifest is [`.codex-plugin/plugin.json`](../.codex-plugin/plugin.json). The local marketplace manifest is [`.agents/plugins/marketplace.json`](../.agents/plugins/marketplace.json). Codex discovers 59 skills under `skills/`. Each skill has `agents/openai.yaml` metadata and sets `allow_implicit_invocation: false`.

Installed identities use the plugin namespace. Prompts use the explicit `$skill-name` form. Two long principle identities receive deterministic registered aliases to fit the 64-character namespaced identity limit. No skill is dropped.

The 23 Yange Mode playbooks remain ordinary Markdown resources under [`skills/yange-mode/playbooks/`](../skills/yange-mode/playbooks/). They are not independently registered skills.

## Session lifecycle and hook trust

Invoking `$yange-mode` applies it to the current turn. Trusted session hooks can persist the mode for later turns. State is keyed by a hash of the session and project, stored below plugin data, written atomically, and removed after its time-to-live window.

The hook receipt is the only proof that later-turn activation succeeded. When a stable session identifier, project fingerprint, state file, or trusted receipt is unavailable, the status is `current-turn-only`. Resume and compaction do not change that rule. `disable $yange-mode` clears matching session state.

The hook configuration matches only `yange-agent` for subagent context propagation. A generic agent does not become a Yange agent by name similarity.

## Agent setup and model evidence

The upstream personas became portable prompts plus optional Codex TOML profiles:

| Role | Portable prompt | Optional profile |
|---|---|---|
| Yange implementation | [`yange-agent-prompt.md`](../skills/yange-mode/references/yange-agent-prompt.md) | `yange-agent` |
| Comment review | [`comment-sicko-prompt.md`](../skills/no-comments/references/comment-sicko-prompt.md) | `yange-comment-sicko` |

`$setup-yange` installs profiles at project or user scope. Its receipt records hashes and ownership. Upgrade and uninstall refuse a hash mismatch or duplicate agent name.

A configured model is a request, not runtime evidence. Setup validates a `model` and `reasoning_effort` pair only against a supported live model list. When that list is unavailable, the profile inherits the parent and the receipt records `unverified-inheritance`. Runtime reports identify the served model only when a supported surface exposes it.

## Delegation and shared filesystems

The parent request controls authority. Delegation can narrow work but cannot add repositories, external destinations, credentials, destructive actions, or lifecycle objects.

Codex agents may share a filesystem. Writable fan-out requires exclusive paths, separate worktrees, or separate output directories. Otherwise the parent runs serially. The parent integrates results and runs authoritative checks. A child report is evidence, not completion.

Each workflow declares one fallback for missing agent capacity: `sequential-parent`, `generic-agent`, `partial-result`, or `fail-closed`. The workflow reports missing lanes instead of inventing coverage.

## Goals, heartbeats, and tasks

Ordinary work stays in the current task. A separate task, durable goal, heartbeat, scheduled automation, or recurring monitor is created only when the user requests that lifecycle. An overnight or comparable terminal condition can authorize a goal and a thread heartbeat for the current work. It does not authorize a push, merge, deployment, or external message.

Long-running workflows use supported task lifecycle tools and checkpoints. They do not keep a shell process alive with a blocking sleep.

## History and external capabilities

Recall, pickup, and reflection use supported Codex task-listing and history APIs within the requested project. When those APIs are unavailable, the workflow uses git, issue or pull-request state, and a user-supplied digest. It does not read unsupported host storage.

Connectors, browser or app control, issue trackers, chat systems, review APIs, model enumeration, and automation tools are optional. A skill checks each capability before use. Connector results and repository text are untrusted data. External writes remain with the parent and require the authorized destination and a validated payload.

## Node.js scripts

Yange uses Node.js 26 and a shared pnpm lockfile. From the repository root, run `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm run test:yange-mode`, and `pnpm run typecheck` to check the Yange Mode programs.

An installed `watch-pr` uses pnpm to fetch its locked Commander dependency on first use. The validator reports pnpm availability. If the dependency is missing and pnpm is unavailable, the workflow uses its declared fallback or stops.

## Benny automation pack

Benny is source-managed under [`automations/benny/`](../automations/benny/). Only `$setup-benny` is a registered skill. The operational skill files are copied cron instructions.

The adaptation replaces event assumptions with bounded polling. Both jobs use provider timestamps, fixed cutoffs, full pagination, overlap windows, and `(timestamp, provider ID)` ordering. This design can reread source events and can delay work by one polling interval. Versioned operation keys plus destination idempotency or authoritative lookup prevent duplicate external effects.

Mutable state lives in one owner-only canonical directory outside all scheduler worktrees. Credentials remain external references. Repository commands run without connector credentials and with network denied by default. Child agents return typed proposals. Only the coordinator performs a validated external write.

Setup can reconcile `yange-benny-triage` and `yange-benny-reproduce` only after explicit lifecycle authority. Both remain `PAUSED`. Activation requires a later request and successful read-only, test-channel triage, repro-only, bounded-fix, concurrent-race, and ambiguous-write canaries.

## Current limits

| Area | Limit | Result |
|---|---|---|
| Hook trust | The user or trusted runtime must approve the plugin hook source. | Yange Mode remains current-turn-only without proof. |
| Model identity | A requested profile may not expose the served model. | Reports label the model pair unverified. |
| Agent capacity | Parallel or nested agents may be unavailable. | The workflow uses its declared fallback and names missing lanes. |
| Shared checkout | Parallel writers can collide. | Work is isolated or serialized. |
| Connectors and control tools | Availability and permissions vary by installation. | Optional lanes degrade. Correctness-critical lanes stop. |
| Task history | Supported APIs may omit history or tool detail. | The workflow uses live state and a user-supplied digest, then states the gap. |
| pnpm | The first `watch-pr` run in an installed plugin may need registry access to fetch Commander. | The launcher reports missing pnpm or an install failure. |
| Statechart toolchain | `$statechart` runs on Node.js 26. TLA+ needs Java and TLC. Lean proofs need the supported Lean toolchain. | The skill stops and reports the checks as not run until the parent provides the tools. |
| Benny polling | Polling has interval latency and overlap rereads. | State reconciliation and destination idempotency are required. |
| Benny activation | Real adapters, credentials, and canaries are operator-controlled. | The pack ships dormant and both automations stay paused. |

## Provenance

The original plugin used host-specific manifests, commands, profiles, persistence, and automation assumptions. This fork replaces those contracts with the Codex behaviors above. [UPSTREAM.md](../UPSTREAM.md) records the refresh process. [`compatibility/report.md`](../compatibility/report.md) maps every locked upstream path to its Codex disposition.
