Delegation, lifecycle, isolation, history, and capability fallbacks follow `../references/codex-agent-runtime.md`.

### Eval

**You own the experiment design. Plan, blind, run, synthesize.**

Evals measure how a skill, structural, or prompt change affects agent behavior. Match the effort to the decision. Use direct checks for mechanical changes and reserve full evals for changes with uncertain behavior. Candidates must run blind, since knowing they are being evaluated can change their behavior.

**Non-negotiables for blinding:**

- No `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate`, or `arena` in any directory, file, or prompt the candidate sees.
- The candidate prompt looks like an organic user request. State the goal, not the meta. "build me a small todo cli" not "show me how you follow the principles chain".
- No chain-eliciting cues. Don't ask the candidate to list which skills, principles, or files they applied; that meta-prompt inflates citation behavior. Ask for design notes generally and grade chain-following from code shape, not self-report.
- Sanitize directory and slug names. Use project-shaped names a user might pick, not labels like `candidate-1` or `agent-a`.
- Don't tell the candidate other candidates exist.
- The judge can know it's judging but sees outputs by sanitized label only, never by model name.
- Comparing two variants: one judge scores both sets on the same scale, blind to which set each came from. If judging pairwise, use the same rubric and swap A/B order across two passes. Count order flips as ties and check whether winners are simply longer.

**Steps:**

1. **Frame and preregister.** Freeze the variants, tasks, checks, exclusion rule, and threshold for promoting the change. Pair each variant with an unchanged control for the same task and model. Include a negative-control task when an edit could trigger on unrelated work. For multi-part edits, test a minimal subset or remove one part at a time to see what contributes. Define deterministic checks first and write 3–6 rubric criteria for anything that requires judgment. Keep the checks and rubric hidden from candidates.
2. **Set up sanitized environments.** Per-candidate working dir with the variant in place. Plant any context an organic task would have: a project skeleton, the skills the candidate would naturally read.
3. **Write realistic prompts.** Use the same user-facing prompt across conditions for each task. Pilot the unchanged control once before scaling up to check that the tasks can distinguish improvements from regressions.
4. **Run isolated candidates** using the **arena** skill's Phase B and the Codex runtime contract for authority, profiles, and reasoning effort. Keep the prompt and model settings fixed across conditions within each comparison. When run-to-run variation could flip the verdict, take at least two independent runs per condition and report the spread. Treat gaps inside the observed variation as inconclusive.
5. **Grade deterministic checks first.** When the checks leave subjective questions open, use an independent blinded judge through the **arena** skill's Phase C and disclose any unavailable judging capability. Give the judge sanitized artifacts and the subjective rubric.
6. **Verify what candidates actually read.** Check that each candidate used its assigned guidance and did not read other variants, evaluation history, or other runs. Use supported task history scoped to the evaluation or captured tool receipts, file access evidence, and the artifact. Label gaps in evidence and follow the runtime contract for history access. Report totals over all assigned runs before showing any adherent subset when runs drop out or cross conditions.
7. **Review every candidate output.** Compare with the checks and judge's findings. Investigate disagreements and include blinded baseline and variant examples when people need to assess prose or judgment directly.

**Reply** with the variant, checks and rubric, per-candidate notes, judge findings when available, blinded examples when relevant, and a recommendation to promote, trim, or reject the change.
