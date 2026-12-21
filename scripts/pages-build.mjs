import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

// Cross-platform wrapper for the Cloudflare Pages build.
// @cloudflare/next-on-pages spawns `npx vercel build` without a shell, which
// fails on Windows with `spawn npx ENOENT` because npx is npx.cmd there.
// Running `vercel build` first (through the shell) and then next-on-pages with
// --skip-build produces the same .vercel/output/static result on every OS.

const root = process.cwd();
const projectJson = path.join(root, ".vercel", "project.json");

// Same placeholder project file that next-on-pages writes before calling vercel build.
if (!existsSync(projectJson)) {
  mkdirSync(path.join(root, ".vercel"), { recursive: true });
  writeFileSync(
    projectJson,
    JSON.stringify({ projectId: "_", orgId: "_", settings: { framework: "nextjs" } }, null, 2)
  );
}

function run(args) {
  const result = spawnSync("npx", args, {
    cwd: root,
    env: process.env,
    stdio: "inherit",
    shell: true,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run(["--no-install", "vercel", "build"]);
run(["--no-install", "next-on-pages", "--skip-build"]);
