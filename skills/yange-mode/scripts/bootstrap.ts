import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const workspace = fileURLToPath(new URL("../../../", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8"));
const installedManifest = join(import.meta.dirname, "node_modules", "commander", "package.json");

export function ensureDependenciesInstalled(): void {
  if (
    existsSync(installedManifest) &&
    JSON.parse(readFileSync(installedManifest, "utf8")).version === manifest.dependencies.commander
  ) {
    return;
  }

  const result = spawnSync(
    "pnpm",
    ["--filter", `${manifest.name}>commander`, "install", "--frozen-lockfile", "--ignore-scripts"],
    { cwd: workspace, encoding: "utf8" },
  );
  if (result.error) {
    if ("code" in result.error && result.error.code === "ENOENT") {
      throw new Error("pnpm is required to install watch-pr dependencies. Install pnpm and retry.");
    }
    throw result.error;
  }
  if (result.status !== 0) {
    process.stderr.write(result.stdout + result.stderr);
    throw new Error(`pnpm could not install watch-pr dependencies (exit ${result.status ?? result.signal}).`);
  }
}
