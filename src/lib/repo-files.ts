import fs from "node:fs/promises";
import path from "node:path";
import type { LibraryIdentity } from "#src/lib/library-identity";
import { createRemoteSource, type RemoteCache } from "#src/lib/remote-source";

export function siblingRoot(): string {
  return path.resolve(process.env.DOCS_SIBLING_ROOT ?? path.join(process.cwd(), ".."));
}

function isMissing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ENOENT" || code === "ENOTDIR";
}

export async function readOptionalFile(file: string): Promise<string | null> {
  try {
    return await fs.readFile(file, "utf-8");
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

function diskCache(root: string): RemoteCache {
  return {
    async read(key) {
      const file = path.join(root, key);
      const value = await readOptionalFile(file);
      if (value !== null) return value;
      return (await pathExists(`${file}.absent`)) ? null : undefined;
    },
    async write(key, value) {
      const file = path.join(root, key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(value === null ? `${file}.absent` : file, value ?? "", "utf-8");
    },
  };
}

async function readPinnedCommits(): Promise<Record<string, string> | undefined> {
  const file = process.env.DOCS_COMMITS;
  return file ? (JSON.parse(await fs.readFile(file, "utf-8")) as Record<string, string>) : undefined;
}

export async function createRepoFiles() {
  const remote = createRemoteSource({
    fetch: (url, init) => fetch(url, init),
    cache: diskCache(path.resolve(process.cwd(), ".cache/docs")),
    token: process.env.GITHUB_TOKEN,
    pinnedCommits: await readPinnedCommits(),
  });
  const remoteOnly = process.env.DOCS_SOURCE === "remote";
  const remoteAllowed = remoteOnly || process.env.DOCS_ALLOW_REMOTE === "true" || process.env.CI === "true";

  async function localCheckout(lib: LibraryIdentity): Promise<string | null> {
    const checkout = path.join(siblingRoot(), lib.localDir);
    if (!remoteOnly && (await pathExists(checkout))) return checkout;
    if (remoteAllowed) return null;
    throw new Error(
      `No checkout of ${lib.repo} at ${checkout} and remote fetching is off. Set DOCS_ALLOW_REMOTE=true.`,
    );
  }

  async function readRepoFile(lib: LibraryIdentity, file: string): Promise<string | null> {
    const checkout = await localCheckout(lib);
    if (checkout === null) return remote.readFile(lib.repo, lib.branch, file);
    return readOptionalFile(path.join(checkout, file));
  }

  async function listRepoDirectories(lib: LibraryIdentity, directory: string): Promise<string[]> {
    const checkout = await localCheckout(lib);
    if (checkout === null) return remote.listDirectories(lib.repo, lib.branch, directory);
    try {
      const entries = await fs.readdir(path.join(checkout, directory), { withFileTypes: true });
      return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch (error) {
      if (isMissing(error)) return [];
      throw error;
    }
  }

  async function hasSource(lib: LibraryIdentity): Promise<boolean> {
    return remoteAllowed || (await pathExists(path.join(siblingRoot(), lib.localDir)));
  }

  return { readRepoFile, listRepoDirectories, hasSource };
}
