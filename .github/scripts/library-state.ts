import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile } from "node:fs/promises";
import { promisify } from "node:util";
import { libraryIdentities } from "../../src/lib/library-identity";

const run = promisify(execFile);
const TIMEOUT_MILLISECONDS = 30_000;

async function headCommit(repo: string, branch: string): Promise<string> {
  const { stdout } = await run("git", ["ls-remote", `https://github.com/${repo}`, `refs/heads/${branch}`], {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    timeout: TIMEOUT_MILLISECONDS,
  });
  const sha = stdout.split("\t")[0];
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`No branch ${branch} in ${repo}`);
  return sha;
}

const lines = await Promise.all(
  libraryIdentities.map(async (lib) => `${lib.repo} ${await headCommit(lib.repo, lib.branch)}`),
);
const fingerprint = createHash("sha256").update(lines.toSorted().join("\n")).digest("hex");

console.log(`fingerprint=${fingerprint} (${lines.length} libraries)`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `fingerprint=${fingerprint}\n`);
