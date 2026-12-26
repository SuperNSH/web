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

export function createRepoFiles() {
  const remote = createRemoteSource({
    fetch: (url, init) => fetch(url, init),
    cache: diskCache(path.resolve(process.cwd(), ".cache/docs")),
    token: process.env.GITHUB_TOKEN,
  });

  return async function readRepoFile(lib: LibraryIdentity, file: string): Promise<string | null> {
    const remoteOnly = process.env.DOCS_SOURCE === "remote";
    const checkout = path.join(siblingRoot(), lib.localDir);
    if (!remoteOnly && (await pathExists(checkout))) {
      return readOptionalFile(path.join(checkout, file));
    }
    if (remoteOnly || process.env.DOCS_ALLOW_REMOTE === "true" || process.env.CI === "true") {
      return remote.readFile(lib.repo, lib.branch, file);
    }
    throw new Error(
      `No checkout of ${lib.repo} at ${checkout} and remote fetching is off. Set DOCS_ALLOW_REMOTE=true.`,
    );
  };
}
