import path from "node:path";
import type { Loader, LoaderContext } from "astro/loaders";
import { libraryIdentities } from "#src/lib/library-identity";
import { loadLibraries, readRepoFile, type Library } from "#src/lib/load-libraries";
import { siblingRoot } from "#src/lib/repo-files";
import type { SiteDocsManifest } from "#src/lib/site-docs-schema";

type DataEntry = Parameters<LoaderContext["store"]["set"]>[0];

const RELOAD_DELAY_MILLISECONDS = 200;
const WATCHED_PATHS = ["site-docs", "README.md", "Cargo.toml", "nsh.json", "package.json"];

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim().replace(/^["']|["']$/g, "");
    if (key) data[key] = val;
  }
  return { data, body: match[2] };
}

function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^\s*#\s+[^\r\n]+\r?\n+/, "");
}

function rewriteRepoRelativeLinks(markdown: string, lib: Library): string {
  return markdown.replace(
    /(!?\[[^\]]*\])\(([^)\s]+)\)/g,
    (match, label: string, rawTarget: string) => {
      if (/^(https?:|mailto:|tel:|#|\/)/.test(rawTarget)) return match;
      const clean = rawTarget.replace(/^\.\//, "");
      if (clean.startsWith("../")) {
        const sibling = clean.replace(/^\.\.\//, "").split("/")[0];
        return `${label}(https://github.com/SuperNSH/${sibling})`;
      }
      return `${label}(https://github.com/${lib.repo}/blob/${lib.branch}/${clean})`;
    },
  );
}

async function storeMarkdownEntry(
  ctx: LoaderContext,
  entries: DataEntry[],
  opts: {
    id: string;
    library: string;
    version: string;
    slug: string;
    group: string;
    tab: "get-started" | "guides" | "examples" | "api";
    order: number;
    title: string;
    summary: string;
    lang: "rust" | "tsx" | "both";
    badge?: string;
    editUrl: string;
    source: "site-docs" | "readme";
    body: string;
  },
) {
  const rendered = await ctx.renderMarkdown(opts.body);
  const data = await ctx.parseData({
    id: opts.id,
    data: {
      library: opts.library,
      version: opts.version,
      slug: opts.slug,
      group: opts.group,
      tab: opts.tab,
      order: opts.order,
      title: opts.title,
      summary: opts.summary,
      lang: opts.lang,
      badge: opts.badge,
      editUrl: opts.editUrl,
      source: opts.source,
    },
  });
  entries.push({
    id: opts.id,
    data,
    body: opts.body,
    rendered,
    digest: ctx.generateDigest(opts.body + JSON.stringify(data)),
  });
}

async function loadFromManifest(
  ctx: LoaderContext,
  entries: DataEntry[],
  lib: Library,
  manifest: SiteDocsManifest,
) {
  let order = 0;
  for (const group of manifest.groups) {
    for (const item of group.items) {
      const raw = await readRepoFile(lib, `site-docs/${item.file}`);
      if (!raw) {
        throw new Error(`Missing markdown file site-docs/${item.file} in ${lib.repo}`);
      }
      const { data: fm, body } = parseFrontmatter(raw);
      const lang = item.lang ?? "both";
      const badge = item.badge ?? (lang === "rust" ? "Rust" : lang === "tsx" ? "TSX" : undefined);
      await storeMarkdownEntry(ctx, entries, {
        id: `${lib.slug}/${item.slug}`,
        library: lib.slug,
        version: lib.version,
        slug: item.slug,
        group: group.label,
        tab: group.tab,
        order,
        title: fm.title ?? item.title,
        summary: fm.summary ?? manifest.tagline,
        lang,
        badge,
        editUrl: `https://github.com/${lib.repo}/edit/${lib.branch}/site-docs/${item.file}`,
        source: "site-docs",
        body: stripLeadingH1(body),
      });
      order += 1;
    }
  }
}

async function loadFromReadme(ctx: LoaderContext, entries: DataEntry[], lib: Library) {
  const readme = await readRepoFile(lib, "README.md");
  if (readme === null) {
    throw new Error(`${lib.repo} has neither site-docs/docs.json nor README.md`);
  }
  await storeMarkdownEntry(ctx, entries, {
    id: `${lib.slug}/overview`,
    library: lib.slug,
    version: lib.version,
    slug: "overview",
    group: "Getting Started",
    tab: "get-started",
    order: 0,
    title: "Overview",
    summary: lib.tagline,
    lang: "both",
    editUrl: `https://github.com/${lib.repo}/blob/${lib.branch}/README.md`,
    source: "readme",
    body: rewriteRepoRelativeLinks(stripLeadingH1(readme), lib),
  });
}

async function loadDocs(ctx: LoaderContext, fresh: boolean) {
  const libraries = await loadLibraries({ fresh });
  const perLibrary = await Promise.all(
    libraries.map(async (lib) => {
      const entries: DataEntry[] = [];
      if (lib.manifest) await loadFromManifest(ctx, entries, lib, lib.manifest);
      else await loadFromReadme(ctx, entries, lib);
      return entries;
    }),
  );
  ctx.store.clear();
  for (const entry of perLibrary.flat()) ctx.store.set(entry);
}

function watchSiblings(ctx: LoaderContext) {
  const { watcher } = ctx;
  if (!watcher) return;
  const root = siblingRoot();
  const targets = libraryIdentities.flatMap((lib) =>
    WATCHED_PATHS.map((entry) => path.join(root, lib.localDir, entry)),
  );
  const isWatched = (file: string) =>
    targets.some((target) => file === target || file.startsWith(`${target}${path.sep}`));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();
  const reload = (file: string) => {
    if (!isWatched(file)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      queue = queue.then(async () => {
        try {
          await loadDocs(ctx, true);
          ctx.logger.info("Reloaded library docs");
        } catch (error) {
          ctx.logger.error(error instanceof Error ? error.message : String(error));
        }
      });
    }, RELOAD_DELAY_MILLISECONDS);
  };
  watcher.add(targets);
  for (const event of ["add", "change", "unlink"] as const) watcher.on(event, reload);
}

export function libraryDocsLoader(): Loader {
  let watching = false;
  return {
    name: "supernsh-multi-repo-docs-loader",
    async load(ctx) {
      await loadDocs(ctx, Boolean(ctx.watcher));
      if (watching) return;
      watching = true;
      watchSiblings(ctx);
    },
  };
}
