import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const scripts = join(root, "skills", "yange-mode", "scripts");
const watchPr = join(scripts, "watch-pr", "watch-pr");

test("Codex package identity is consistent", () => {
  const packageJson = JSON.parse(readFileSync(join(scripts, "package.json"), "utf8"));
  const lock = readFileSync(join(root, "pnpm-lock.yaml"), "utf8");
  assert.equal(packageJson.name, "@yange/yange-mode-tools");
  assert.match(lock, /^  skills\/yange-mode\/scripts:/m);
  assert.doesNotMatch(lock, /@cursor-skill/);
  const checker = readFileSync(join(scripts, "check-plan.mjs"), "utf8");
  assert.doesNotMatch(checker, /grok-4\.6-fast-xhigh|"\/goal"/);
  assert.match(checker, /configured fast profile/);
});

test("watch-pr reports missing pnpm before creating dependency state", (context) => {
  const fixture = mkdtempSync(join(tmpdir(), "yange-pnpm-preflight-"));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  const bin = join(fixture, "bin");
  const packageDir = join(fixture, "skills", "yange-mode", "scripts");
  mkdirSync(bin);
  symlinkSync(process.execPath, join(bin, "node"));
  cpSync(scripts, packageDir, {
    recursive: true,
    filter: (source) => !source.split(sep).includes("node_modules"),
  });
  const result = spawnSync(join(packageDir, "watch-pr", "watch-pr"), ["--help"], {
    env: { ...process.env, PATH: bin },
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /pnpm is required to install watch-pr dependencies\./);
  assert.equal(existsSync(join(packageDir, "node_modules")), false);
});

test("watch-pr reports missing Node.js", (context) => {
  const fixture = mkdtempSync(join(tmpdir(), "yange-node-preflight-"));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  const result = spawnSync(watchPr, ["--help"], {
    env: { ...process.env, PATH: fixture },
    encoding: "utf8",
  });
  assert.equal(result.status, 127);
  assert.equal(result.stderr, "watch-pr requires Node.js 26.\n");
});

test("worktree audit contains no private transcript lookup or delete command", () => {
  const source = readFileSync(join(scripts, "worktree-audit.sh"), "utf8");
  assert.doesNotMatch(source, /\.cursor|agent-transcripts|rm\s+-rf/);
  assert.match(source, /LAST_TASK_USE/);
});

test("worktree audit keeps nested and stale worktrees behind a task-use gate", () => {
  const fixture = mkdtempSync(join(tmpdir(), "yange-worktree-audit-"));
  const repo = join(fixture, "repo with spaces");
  const nested = join(fixture, "nested", "worktree with spaces");
  mkdirSync(repo, { recursive: true });
  const git = (...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" });
  git("init", "--initial-branch=main");
  git("config", "user.name", "Yange Test");
  git("config", "user.email", "yange@example.invalid");
  writeFileSync(join(repo, "tracked.txt"), "baseline\n");
  git("add", "tracked.txt");
  git("commit", "-m", "baseline");
  mkdirSync(dirname(nested), { recursive: true });
  git("worktree", "add", "-b", "nested-work", nested);

  const script = join(scripts, "worktree-audit.sh");
  const first = execFileSync(script, [repo], {
    env: { ...process.env, YANGE_SKIP_GITHUB: "1" },
    encoding: "utf8",
  });
  assert.match(first, /LAST_TASK_USE/);
  assert.match(first, /needs-task-check/);
  assert.match(first, new RegExp(nested.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(existsSync(nested), true);

  rmSync(nested, { recursive: true, force: true });
  const before = git("worktree", "list", "--porcelain");
  const second = execFileSync(script, [repo], {
    env: { ...process.env, YANGE_SKIP_GITHUB: "1" },
    encoding: "utf8",
  });
  const after = git("worktree", "list", "--porcelain");
  assert.match(second, /needs-task-check/);
  assert.equal(after, before);
  assert.match(after, new RegExp(nested.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  rmSync(fixture, { recursive: true, force: true });
});

test("decision log rejects a directory target without modifying it", () => {
  const fixture = mkdtempSync(join(tmpdir(), "yange-log-boundary-"));
  const script = join(root, "skills", "show-me-your-work", "scripts", "log.sh");
  const before = execFileSync("find", [fixture, "-maxdepth", "1", "-print"], { encoding: "utf8" });
  const result = spawnSync(script, [fixture, "phase", "decision", "why", "evidence", "result"], { encoding: "utf8" });
  const after = execFileSync("find", [fixture, "-maxdepth", "1", "-print"], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /log path must name a file/);
  assert.equal(after, before);
  rmSync(fixture, { recursive: true, force: true });
});
