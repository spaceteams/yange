import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { validatePlugin } from "../scripts/validate-plugin.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("skill resources resolve from an installed cache-like copy", async (context) => {
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yange-installed-cache-"));
  context.after(() => fs.rm(temporary, { recursive: true, force: true }));
  const installed = path.join(temporary, "yange", "0.5.0");
  await fs.cp(root, installed, {
    recursive: true,
    filter: (source) => !source.split(path.sep).some((part) => part === ".git" || part === "node_modules"),
  });

  const report = await validatePlugin(installed, { probePnpm: true });
  assert.deepEqual(report.errors, []);
  assert.equal(report.inventory.discovered, report.inventory.expected);
  assert.match(report.capabilities.pnpm.status, /^(available|unavailable)$/);
  assert.equal(typeof report.capabilities.pnpm.detail, "string");
});

test("a missing installed resource fails with its owning skill", async (context) => {
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "yange-resource-test-"));
  context.after(() => fs.rm(temporary, { recursive: true, force: true }));
  await fs.cp(root, temporary, {
    recursive: true,
    filter: (source) => !source.split(path.sep).some((part) => part === ".git" || part === "node_modules"),
  });
  await fs.rm(path.join(temporary, "skills/yange-mode/worker.md"));

  const report = await validatePlugin(temporary, { probePnpm: false });
  assert.match(report.errors.join("\n"), /yange-mode.*worker\.md/);
});
