# Prompts worth copying

Replace the placeholders with real paths, skills, and finish checks.

## Understand

- `$yange-mode read <thread>. restate the underlying issue in your own words, in plain english.`
- `$in-your-own-words <long or messy ask>`
- `$sharpen <the prompt you're about to send>`
- `$reframe <what you're building, in your own words>`
- `$yange-mode investigate why <symptom>. give me what we know, what data you used, and your best hypotheses. don't change any code yet.`
- `use $how to understand <subsystem>. then use $why to find out why it broke recently.`
- `$recall my work on <topic> from last week, then read <issue>.`
- `$teach me why you implemented it this way and not <other way>. what did you trade off?`
- `$yange-mode take over this branch. read the decision log, find what's done, and continue. don't redo finished work.`

## Build

- Bug: `$yange-mode reproduce <symptom> first. Then fix the root cause and verify the real behavior.`
- Bug in an app: `$yange-mode reproduce this with $verify-<app>. If it also occurs on the base branch, fix it and provide the required visual proof.`
- Bug with a low-cost test: `$yange-mode reproduce <bug>. If a low-cost test can exercise it, use $tdd. Then fix and rerun it.`
- Feature: `$yange-mode add <behavior>. Keep <current output> byte-identical. Verify both.`
- Refactor: `$yange-mode move <code> into one module with no behavior change. Record the current output first and prove it is unchanged.`
- Performance: `$yange-mode <operation> takes <time> on <fixture>. Trace it, fix the measured cause, and show before and after results.`

## Design and plan

- `$yange-mode prototype several options for <feature>. Capture outputs for comparison.`
- `$yange-mode we need <feature>. Use $architect first and answer open questions with prototypes. Stop for design review before implementation.`
- `$yange-mode write a short usage tutorial for <new package> first. Then use $teach to compare it with the current package.`
- `$arena give a second opinion on this task and its current approach.`
- `$yange-mode turn this design into a plan of small, verifiable pull requests. Give each pull request its own checks.`

## Review and ship

- `$interrogate review the complete branch. Do not change code. Report real bugs or regressions.` Read the Dropped list too.
- `$no-prose audit <directory or file> for agent instructions our checks already enforce.`
- `$create-formal-verification-skill prove <property> holds in <module>, even when <steps> interleave or retry.` After merges or refactors in that code, run `$maintain-formal-verification-skill`.
- `$swarm check each package under <directory> with its check script. Use one read-only worker for each package and return one report.`
- `$yange-mode prepare the pull request with small ordered commits and evidence in the description.`
- `$yange-mode babysit pull request <number> until it is merge-ready. Do not merge it.`
- `$yange-mode land the stack.` Use this only when you authorize the landing action.

## Away and back

- `$yange-mode keep working in a separate worktree from <base>. Done means <checks>. Keep a decision log. Commits are allowed, but do not push or open a pull request. Stop for credentials or a product decision.`
- `$show-me-your-work summarize the unattended run. Start with the Attention section.`
- `$ketchup` catches you up on this chat since your last message and lists every call that waits on you.
- `$yange-mode full autopilot on this queue. Each item is independent.`
- `$yange-mode autopilot these changes, but do not merge. I will land them.`
- `$reflect capture the reusable lesson. Show proposed skill edits for approval.`
- `$bro` restates the last reply in plain language.
