import { describe, expect, test } from "bun:test";
import { createRemoteSource, type RemoteCache } from "../src/lib/remote-source";

const SHA = "a".repeat(40);

function memoryCache(): RemoteCache {
  const values = new Map<string, string | null>();
  return {
    read: (key) => Promise.resolve(values.get(key)),
    write: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
  };
}

function fakeFetch(files: (url: string) => Response | Error) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const result = url.startsWith("https://api.github.com/") ? new Response(SHA) : files(url);
    return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
  };
  return { calls, fetch };
}

function sequence(...results: (Response | Error)[]) {
  return () => results.shift() ?? new Error("no more responses");
}

function source(fake: ReturnType<typeof fakeFetch>, waits: number[] = [], cache = memoryCache()) {
  return createRemoteSource({
    fetch: fake.fetch,
    cache,
    token: "secret",
    sleep: (milliseconds) => {
      waits.push(milliseconds);
      return Promise.resolve();
    },
  });
}

describe("remote source", () => {
  test("reads at a pinned commit without asking for the branch head", async () => {
    const pinned = "b".repeat(40);
    const fake = fakeFetch(() => new Response("body"));
    const remote = createRemoteSource({
      fetch: fake.fetch,
      cache: memoryCache(),
      pinnedCommits: { "SuperNSH/query@master": pinned },
    });
    await remote.readFile("SuperNSH/query", "master", "README.md");
    expect(fake.calls.map((call) => call.url)).toEqual([
      `https://raw.githubusercontent.com/SuperNSH/query/${pinned}/README.md`,
    ]);
  });

  test("resolves the branch once and reads raw files at that commit", async () => {
    const fake = fakeFetch(() => new Response("body"));
    const remote = source(fake);
    await Promise.all([
      remote.readFile("SuperNSH/query", "master", "README.md"),
      remote.readFile("SuperNSH/query", "master", "Cargo.toml"),
    ]);
    expect(fake.calls.map((call) => call.url).sort()).toEqual([
      "https://api.github.com/repos/SuperNSH/query/commits/master",
      `https://raw.githubusercontent.com/SuperNSH/query/${SHA}/Cargo.toml`,
      `https://raw.githubusercontent.com/SuperNSH/query/${SHA}/README.md`,
    ]);
  });

  test("sends the token to github.com hosts only", async () => {
    const fake = fakeFetch(() => new Response("body"));
    await source(fake).readFile("SuperNSH/query", "master", "README.md");
    const tokens = fake.calls.map((call) => (call.init.headers as Record<string, string>).authorization);
    expect(tokens).toEqual(["Bearer secret", undefined]);
    expect(fake.calls.every((call) => call.init.signal instanceof AbortSignal)).toBe(true);
  });

  test("returns null for a missing file and remembers it", async () => {
    const fake = fakeFetch(sequence(new Response("", { status: 404 })));
    const remote = source(fake);
    expect(await remote.readFile("SuperNSH/query", "master", "nsh.json")).toBeNull();
    expect(await remote.readFile("SuperNSH/query", "master", "nsh.json")).toBeNull();
    expect(fake.calls).toHaveLength(2);
  });

  test("retries network errors, 429 and 5xx with backoff", async () => {
    const waits: number[] = [];
    const fake = fakeFetch(
      sequence(
        new Error("socket closed"),
        new Response("", { status: 429, headers: { "retry-after": "2" } }),
        new Response("", { status: 503 }),
        new Response("body"),
      ),
    );
    expect(await source(fake, waits).readFile("SuperNSH/query", "master", "README.md")).toBe("body");
    expect(waits).toEqual([500, 2000, 2000]);
  });

  test("fails with the repo and file after the last retry, and caches nothing", async () => {
    const cache = memoryCache();
    const fake = fakeFetch(() => new Response("", { status: 500 }));
    await expect(source(fake, [], cache).readFile("SuperNSH/query", "master", "README.md")).rejects.toThrow(
      "Could not fetch README.md from SuperNSH/query: HTTP 500 after 4 attempts",
    );
    expect(await cache.read(`SuperNSH__query@${SHA}/README.md`)).toBeUndefined();
  });

  test("fails at once on any other status", async () => {
    const fake = fakeFetch(() => new Response("", { status: 403 }));
    await expect(source(fake).readFile("SuperNSH/query", "master", "README.md")).rejects.toThrow("HTTP 403");
    expect(fake.calls).toHaveLength(2);
  });

  test("fails when the repository or branch is missing", async () => {
    const remote = createRemoteSource({
      fetch: () => Promise.resolve(new Response("", { status: 404 })),
      cache: memoryCache(),
    });
    await expect(remote.readFile("SuperNSH/none", "master", "README.md")).rejects.toThrow(
      "repository or branch not found",
    );
  });
});
