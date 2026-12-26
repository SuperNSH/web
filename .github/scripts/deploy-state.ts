import { createHash } from "node:crypto";

export type Commits = Readonly<Record<string, string>>;

export function librariesFingerprint(commits: Commits): string {
  const lines = Object.entries(commits).map(([repoAtBranch, sha]) => `${repoAtBranch} ${sha}`);
  return createHash("sha256").update(lines.toSorted().join("\n")).digest("hex");
}

export function deployState(siteCommit: string, libraries: string): string {
  if (!/^[0-9a-f]{40}$/.test(siteCommit)) throw new Error(`Not a site commit: "${siteCommit}"`);
  return `${siteCommit}-${libraries}`;
}
