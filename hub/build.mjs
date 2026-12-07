// Builds hub/dist/<site>/ from each Path's site build.
// Expects the repos as siblings of this AIPath checkout (../FinPath etc.); clones any that are missing.
import { cpSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hub = dirname(fileURLToPath(import.meta.url));
const root = join(hub, "..", "..");
const SITES = { aipath: "AIPath", finpath: "FinPath", datapath: "DataPath", secpath: "SecPath", opspath: "OpsPath",
  designpath: "DesignPath", contentpath: "ContentPath", growthpath: "GrowthPath", hrpath: "HRPath", pmpath: "PMPath", qapath: "QAPath" };
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

rmSync(join(hub, "dist"), { recursive: true, force: true });
for (const [site, repo] of Object.entries(SITES)) {
  const dir = join(root, repo);
  if (!existsSync(dir)) run("git", ["clone", "--depth", "1", `https://github.com/SJA-Pathway/${repo}.git`, dir], root);
  run("node", ["scripts/build.mjs"], join(dir, "site"));
  cpSync(join(dir, "site", "dist"), join(hub, "dist", site), { recursive: true });
  console.log(`  ${site} <- ${repo}/site/dist`);
}
console.log("Built hub/dist");
