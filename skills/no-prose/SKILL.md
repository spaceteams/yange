---
name: no-prose
description: "Audit agent-facing prose, replace enforceable rules with checks, and measure what the remaining instructions contribute. Use for $no-prose."
---

# No prose

Follow the [Codex runtime contract](../poteto-mode/references/codex-agent-runtime.md) for authority, isolation, delegation, and evidence. Inventory the files the user names, or scan the project for an explicitly requested repository-wide audit. A request for an audit alone calls for findings and proposed changes. Apply edits and run experiments only within the authority the task grants.

## Inventory and enforce

1. Find agent-facing instructions in scope, including `AGENTS.md`, `.agents/skills/`, and relevant architecture or specification docs. For a multi-file cleanup, record bytes before and after. Classify individual claims as already enforced, mechanically enforceable, or dependent on human judgment.
2. Apply [encode lessons in structure](../principle-encode-lessons-in-structure/SKILL.md). Remove redundant agent instructions when existing checks enforce them. For a new check, prefer a type, API, lint, or test that fails on a real violation and passes on valid behavior. Verify the check before removing the prose it replaces.
3. Preserve operational, risk, security, and policy instructions until verified enforcement covers them. Keep the instructions agents need on every run in the root file and put task-specific judgment in scoped guidance. If only concise guardrails remain in a short file, report the audit findings without a full eval.

## Measure the remaining prose

For material changes to guidance, follow the [Eval playbook](../poteto-mode/playbooks/eval.md). Pick one or two representative tasks with objective checks and stress probes. Before running, set a minimum benefit for the extra text and specify which probes must still pass.

- Compare the current guidance, domain-only guidance, and minimal root instructions. Use three fresh, isolated runs per condition when possible, using the same starting code, prompts, and model settings. Change only the instructions under test.
- Inspect supported task history or captured tool receipts for actual file opens and reads across conditions, including access to history or sibling runs. If the evidence cannot establish isolation or adherence, report the gap and leave the affected prose in place.
- Grade blinded diffs and artifacts with the probes first. For subjective differences, use the Eval playbook's independent judge when available. Remove branch names, commit IDs, and agent notes that could identify a condition.

Report scores and spreads by condition, probe pass rates, byte changes, unopened guidance, and any evidence gaps. Apply the preregistered rule to proposed removals within scope, keep protected instructions, and turn recurring failures into checks where feasible.
