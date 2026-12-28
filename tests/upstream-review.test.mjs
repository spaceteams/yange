import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/review-upstream.mjs", import.meta.url));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "yange-review-test-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const repo = join(cwd, "plugins");
  const write = (path, data) => writeFileSync(join(cwd, path), JSON.stringify(data));
  const git = (...args) => execFileSync("git", ["-C", repo, "-c", "user.name=Test", "-c", "user.email=test@example.org",
    "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { encoding: "utf8" }).trim();
  const commit = (message) => {
    git("add", ".");
    git("commit", "-qm", message);
    return git("rev-parse", "HEAD");
  };
  const run = (...args) => execFileSync(process.execPath, [script, "--repo", repo, ...args],
    { cwd, encoding: "utf8", stdio: "pipe" });
  mkdirSync(join(repo, "pstack"), { recursive: true });
  git("init", "-q", "-b", "main");
  write("plugins/pstack/a", "original");
  const base = commit("original");
  write("upstream.lock.json", { source: { repository: "https://github.com/cursor/plugins", subdirectory: "pstack", commit: base } });
  mkdirSync(join(cwd, "compatibility"));
  write("compatibility/pstack-map.json", { entries: [{ upstreamPath: "a", derivedPath: "local" }] });
  write("local", "Spaceteams edit");
  write("upstream-decisions.json", []);
  const template = "automations/pstack-review/report.html";
  mkdirSync(join(cwd, "automations/pstack-review"), { recursive: true });
  copyFileSync(new URL("../" + template, import.meta.url), join(cwd, template));
  return { cwd, git, write, commit, base, run };
}

test("decisions close one path at one commit and preserve later edits and local changes", (t) => {
  const { cwd, write, commit, base, run } = fixture(t);
  write("plugins/pstack/a", "v2");
  write("plugins/pstack/b with spaces", "added");
  write("plugins/other", "outside pstack");
  const first = commit("mixed");
  write("plugins/pstack/a", "v3");
  const second = commit("later");
  const decisions = [{ commit: first, path: "a", decision: "skipped", reason: "different local behavior" }];
  write("upstream-decisions.json", decisions);
  const output = run();
  assert.equal(run(), output);
  assert.deepEqual(JSON.parse(output), { base, head: second, changes: [
    { commit: first, subject: "mixed", path: "b with spaces", status: "A", derivedPath: null },
    { commit: second, subject: "later", path: "a", status: "M", derivedPath: "local" },
  ] });
  assert.equal(JSON.parse(readFileSync(join(cwd, "local"))), "Spaceteams edit");
  assert.deepEqual(JSON.parse(readFileSync(join(cwd, "upstream-decisions.json"))), decisions);
  write("upstream-decisions.json", [...decisions, { commit: second, path: "a", decision: "ported", reason: "adapted" }]);
  assert.deepEqual(JSON.parse(run("--head", first)).changes, JSON.parse(run()).changes);
  assert.deepEqual(JSON.parse(run("--head", base)).changes, []);
});

test("a merge exposes a move as a deletion and addition once, under the merge commit", (t) => {
  const { git, commit, run } = fixture(t);
  git("checkout", "-qb", "move");
  git("mv", "pstack/a", "pstack/b");
  const side = commit("move");
  git("checkout", "-q", "main");
  git("merge", "--no-ff", "-qm", "integrate", side);
  const head = git("rev-parse", "HEAD");
  assert.deepEqual(JSON.parse(run()).changes.map(({ commit, path, status }) => [commit, path, status]),
    [[head, "a", "D"], [head, "b", "A"]]);
  assert.throws(() => run("--head", side), /first-parent/);
});

test("incomplete, duplicate and unrelated decisions cannot silently hide a change", (t) => {
  const { write, commit, run } = fixture(t);
  write("plugins/pstack/a", "edit");
  const row = { commit: commit("edit"), path: "a", decision: "ported", reason: "adapted" };
  for (const rows of [[row, row], [{ ...row, path: "unknown" }], [{ ...row, reason: "" }], [{ ...row, decision: "later" }]]) {
    write("upstream-decisions.json", rows);
    assert.throws(run, /decision/);
  }
  write("upstream-decisions.json", [row]);
  assert.deepEqual(JSON.parse(run()).changes, []);
});

test("HTML isolates literal paths and shows only the selected first-parent edit", (t) => {
  const { write, commit, run } = fixture(t);
  write("plugins/pstack/[a] file", "first");
  write("plugins/pstack/a file", "unrelated");
  commit("add files");
  write("plugins/pstack/[a] file", "second");
  write("plugins/pstack/a file", "sibling");
  const head = commit("edit files");
  write("plugins/pstack/[a] file", "later");
  commit("another edit");
  const html = run("--html", "--head", head);
  const { changes } = JSON.parse(html.match(/id="data">(.+?)<\/script>/)[1]);
  const edit = changes.find((item) => item.commit === head && item.path === "[a] file");
  assert.match(edit.diff, /^diff --git /);
  assert.match(edit.diff, /^-"first"$/m);
  assert.match(edit.diff, /^\+"second"$/m);
  assert.doesNotMatch(edit.diff, /unrelated|sibling|later/);
  assert.ok(JSON.parse(run()).changes.every((item) => !("diff" in item)));
});

test("binary, non-UTF-8 and oversized files leave the rest of the report readable", (t) => {
  const { cwd, write, commit, run } = fixture(t);
  writeFileSync(join(cwd, "plugins/pstack/binary"), Buffer.from([0, 1]));
  writeFileSync(join(cwd, "plugins/pstack/latin"), Buffer.from([0xff]));
  write("plugins/pstack/large", "x".repeat(300_000));
  write("plugins/pstack/small", "readable");
  commit("mixed content");
  const html = run("--html");
  const { changes } = JSON.parse(html.match(/id="data">(.+?)<\/script>/)[1]);
  const diffs = Object.fromEntries(changes.map(({ path, diff }) => [path, diff]));
  assert.match(diffs.binary, /Binary files/);
  assert.match(diffs.latin, /Non-UTF-8/);
  assert.match(diffs.large, /exceeds/);
  assert.match(diffs.small, /readable/);
  const small = changes.findIndex((item) => item.path === "small");
  const views = [...html.matchAll(/<template id="(diff-[^"]+)">/g)].map((match) => match[1]);
  assert.deepEqual(views, [`diff-${small}-split`, `diff-${small}-unified`]);
});

test("report treats upstream text and agent notes as data", (t) => {
  const { write, commit, run } = fixture(t);
  const payload = "</template></script><script>alert(1)</script><!--DIFF_TEMPLATES-->REPORT_DATA";
  write("plugins/pstack/a", payload);
  const sha = commit(payload);
  write("notes.json", {});
  assert.throws(() => run("--html", "--notes", "notes.json"), /Missing note/);
  write("notes.json", { [sha + ":a"]: payload });
  const html = run("--html", "--notes", "notes.json");
  assert.ok(!html.includes(payload));
  const data = JSON.parse(html.match(/id="data">(.+?)<\/script>/)[1]);
  assert.equal(data.changes[0].note, payload);
  assert.equal(data.changes[0].subject, payload);
  assert.ok(data.changes[0].diff.includes(payload));
  for (const style of ["split", "unified"]) {
    const view = html.split(`<template id="diff-0-${style}">`)[1]?.split("</template>")[0];
    assert.match(view, style === "split" ? /data-diff-type="split"/ : /data-unified/);
    assert.match(view, /data-line-number-content/);
    assert.match(view, /REPORT_DATA/);
    assert.doesNotMatch(view, /<script|<!--DIFF_TEMPLATES-->/);
  }
});
