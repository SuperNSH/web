export interface RemoteCache {
  read(key: string): Promise<string | null | undefined>;
  write(key: string, value: string | null): Promise<void>;
}

export interface RemoteSourceOptions {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  cache: RemoteCache;
  token?: string;
  pinnedCommits?: Readonly<Record<string, string>>;
  sleep?: (milliseconds: number) => Promise<void>;
  timeoutMilliseconds?: number;
  retries?: number;
  concurrency?: number;
}

export class RemoteFetchError extends Error {
  constructor(repo: string, file: string, reason: string) {
    super(`Could not fetch ${file} from ${repo}: ${reason}`);
    this.name = "RemoteFetchError";
  }
}

const MAX_RETRY_AFTER_MILLISECONDS = 30_000;
const BASE_BACKOFF_MILLISECONDS = 500;

function mayReceiveToken(url: string): boolean {
  const { protocol, hostname } = new URL(url);
  return protocol === "https:" && (hostname === "github.com" || hostname.endsWith(".github.com"));
}

function limiter(concurrency: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= concurrency) await new Promise<void>((resolve) => waiting.push(resolve));
    else active += 1;
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active -= 1;
    }
  };
}

type RequesterOptions = Required<Pick<RemoteSourceOptions, "fetch" | "sleep" | "timeoutMilliseconds" | "retries" | "concurrency">> &
  Pick<RemoteSourceOptions, "token">;

function createRequester({ fetch, token, sleep, timeoutMilliseconds, retries, concurrency }: RequesterOptions) {
  const limit = limiter(concurrency);

  async function attempt(url: string, accept: string) {
    const headers: Record<string, string> = { "user-agent": "supernsh-docs-loader", accept };
    if (token && mayReceiveToken(url)) headers.authorization = `Bearer ${token}`;
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMilliseconds) });
    return {
      status: response.status,
      retryAfter: Number(response.headers.get("retry-after")) * 1000,
      body: response.ok ? await response.text() : null,
    };
  }

  async function request(
    url: string,
    accept: string,
    repo: string,
    file: string,
  ): Promise<string | null> {
    let reason = "";
    for (let tries = 0; tries <= retries; tries += 1) {
      let wait = BASE_BACKOFF_MILLISECONDS * 2 ** tries;
      try {
        const result = await limit(() => attempt(url, accept));
        if (result.body !== null) return result.body;
        if (result.status === 404) return null;
        reason = `HTTP ${result.status}`;
        if (result.status !== 429 && result.status < 500) {
          throw new RemoteFetchError(repo, file, reason);
        }
        if (result.retryAfter > 0) wait = Math.min(result.retryAfter, MAX_RETRY_AFTER_MILLISECONDS);
      } catch (error) {
        if (error instanceof RemoteFetchError) throw error;
        reason = error instanceof Error ? error.message : String(error);
      }
      if (tries < retries) await sleep(wait);
    }
    throw new RemoteFetchError(repo, file, `${reason} after ${retries + 1} attempts`);
  }

  return request;
}

export function createRemoteSource(options: RemoteSourceOptions) {
  const {
    fetch,
    cache,
    token,
    pinnedCommits = {},
    sleep = (milliseconds) => new Promise<void>((resolve) => setTimeout(resolve, milliseconds)),
    timeoutMilliseconds = 15_000,
    retries = 3,
    concurrency = 8,
  } = options;
  const request = createRequester({ fetch, token, sleep, timeoutMilliseconds, retries, concurrency });
  const commits = new Map<string, Promise<string>>();

  async function fetchCommit(repo: string, branch: string): Promise<string> {
    const what = `commit of branch ${branch}`;
    const body = await request(
      `https://api.github.com/repos/${repo}/commits/${branch}`,
      "application/vnd.github.sha",
      repo,
      what,
    );
    const sha = body?.trim() ?? "";
    if (!/^[0-9a-f]{40}$/.test(sha)) {
      throw new RemoteFetchError(repo, what, "repository or branch not found");
    }
    return sha;
  }

  function resolveCommit(repo: string, branch: string): Promise<string> {
    const key = `${repo}@${branch}`;
    const pinned = pinnedCommits[key];
    if (pinned) return Promise.resolve(pinned);
    let pending = commits.get(key);
    if (!pending) {
      pending = fetchCommit(repo, branch);
      commits.set(key, pending);
      pending.catch(() => commits.delete(key));
    }
    return pending;
  }

  async function readFile(repo: string, branch: string, file: string): Promise<string | null> {
    const sha = await resolveCommit(repo, branch);
    const key = `${repo.replace("/", "__")}@${sha}/${file}`;
    const cached = await cache.read(key);
    if (cached !== undefined) return cached;
    const body = await request(
      `https://raw.githubusercontent.com/${repo}/${sha}/${file}`,
      "text/plain",
      repo,
      file,
    );
    await cache.write(key, body);
    return body;
  }

  async function listDirectories(repo: string, branch: string, directory: string): Promise<string[]> {
    const sha = await resolveCommit(repo, branch);
    const key = `${repo.replace("/", "__")}@${sha}/${directory}.directories`;
    let body = await cache.read(key);
    if (body === undefined) {
      body = await request(
        `https://api.github.com/repos/${repo}/contents/${directory}?ref=${sha}`,
        "application/vnd.github+json",
        repo,
        directory,
      );
      await cache.write(key, body);
    }
    if (body === null) return [];
    const entries = JSON.parse(body) as { name: string; type: string }[];
    return entries.filter((entry) => entry.type === "dir").map((entry) => entry.name);
  }

  return { resolveCommit, readFile, listDirectories };
}
