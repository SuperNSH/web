import { execFile } from "node:child_process";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { libraryIdentities } from "../../src/lib/library-identity";
import { deployState, librariesFingerprint } from "./deploy-state";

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

const commits = Object.fromEntries(
  await Promise.all(
    libraryIdentities.map(async (lib): Promise<[string, string]> => [
      `${lib.repo}@${lib.branch}`,
      await headCommit(lib.repo, lib.branch),
    ]),
  ),
);
const libraries = librariesFingerprint(commits);
const commitsFile = path.resolve(".cache/library-commits.json");
await mkdir(path.dirname(commitsFile), { recursive: true });
await writeFile(commitsFile, `${JSON.stringify(commits, null, 2)}\n`, "utf-8");

console.log(`libraries=${libraries} (${Object.keys(commits).length} libraries)`);
const { GITHUB_ENV, GITHUB_OUTPUT, GITHUB_SHA = "" } = process.env;
if (GITHUB_ENV) await appendFile(GITHUB_ENV, `DOCS_COMMITS=${commitsFile}\n`);
if (GITHUB_OUTPUT) {
  await appendFile(GITHUB_OUTPUT, `libraries=${libraries}\nstate=${deployState(GITHUB_SHA, libraries)}\n`);
}
