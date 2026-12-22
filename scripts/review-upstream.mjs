#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const sha = /^[0-9a-f]{40}$/;

function review(repo, { commit: base, subdirectory }, requested) {
  const git = (...args) => new TextDecoder("utf-8", { fatal: true }).decode(
    execFileSync("git", ["-C", repo, ...args], { maxBuffer: 32 * 1024 * 1024 }),
  );
  const history = git("rev-list", "--first-parent", "HEAD").trim().split("\n");
  const head = requested ?? history[0];
  const start = history.indexOf(base);
  const end = history.indexOf(head);
  if (end < 0 || start < end) throw new Error("Expected the lock then the requested head on first-parent history");
  const included = new Set(history.slice(end, start));
  const targets = new Map(read("compatibility/pstack-map.json").entries.map(
    ({ upstreamPath, derivedPath }) => [upstreamPath, derivedPath],
  ));

  const log = git("log", "--first-parent", "--reverse", "--diff-merges=first-parent",
    "--no-renames", "--no-color", "--no-show-signature", "--no-notes", "--format=%H%x00%s",
    "--name-status", "-z", `--relative=${subdirectory}`, `${base}..${history[0]}`, "--", `${subdirectory}/`);
  const fields = log.split("\0");
  const pending = new Map();
  let commit, subject;
  for (let i = 0; i < fields.length - 1; i += 2) {
    const tag = fields[i].trim();
    const value = fields[i + 1];
    if (sha.test(tag)) {
      commit = tag;
      subject = value;
    } else {
      if (!commit || !/^[AMDT]$/.test(tag) || !value) throw new Error("Unexpected Git change record");
      pending.set(`${commit}:${value}`, {
        commit, subject, path: value, status: tag, derivedPath: targets.get(value) ?? null,
      });
    }
  }

  const decisions = read("upstream-decisions.json");
  if (!Array.isArray(decisions)) throw new Error("Expected an array of upstream decisions");
  for (const [index, row] of decisions.entries()) {
    const { commit, path, decision, reason } = row ?? {};
    if (typeof commit !== "string" || !sha.test(commit) || typeof path !== "string" ||
        !["ported", "skipped"].includes(decision) || typeof reason !== "string" || !reason.trim()) {
      throw new Error(`Invalid decision at index ${index}. Expected a full commit, path, ported or skipped decision, and reason.`);
    }
    if (!pending.delete(`${commit}:${path}`)) throw new Error(`Duplicate or unknown decision: ${commit}:${path}`);
  }
  return { base, head, changes: [...pending.values()].filter((change) => included.has(change.commit)) };
}

let temporary;
try {
  const { values } = parseArgs({ options: {
    repo: { type: "string" }, head: { type: "string" },
    html: { type: "boolean" }, notes: { type: "string" },
  } });
  const { source } = read("upstream.lock.json");
  if (source.repository !== "https://github.com/cursor/plugins" || source.subdirectory !== "pstack") {
    throw new Error("Expected the Cursor pstack source in upstream.lock.json");
  }
  if (values.repo === undefined) {
    temporary = mkdtempSync(join(tmpdir(), "yange-upstream-"));
    execFileSync("git", ["clone", "--quiet", "--bare", "--filter=blob:none", "--single-branch",
      "--branch", "main", "--no-tags", source.repository, temporary]);
  }
  const report = review(values.repo ?? temporary, source, values.head);
  if (values.notes) {
    const notes = read(values.notes);
    for (const change of report.changes) {
      const note = notes[change.commit + ":" + change.path];
      if (typeof note !== "string" || !note.trim()) throw new Error(`Missing note for ${change.path}`);
      change.note = note;
    }
  }
  if (values.html) {
    const template = readFileSync("automations/pstack-review/report.html", "utf8");
    console.log(template.replace("REPORT_DATA", () => JSON.stringify(report).replaceAll("<", "\\u003c")));
  } else {
    console.log(JSON.stringify(report, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (temporary) rmSync(temporary, { recursive: true, force: true });
}
