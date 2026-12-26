import fs from "node:fs/promises";
import path from "node:path";
import type { Loader, LoaderContext } from "astro/loaders";
import {
  libraryRegistry,
  type LibraryCodeSample,
  type LibraryFeature,
  type LibraryRegistryEntry,
} from "#src/lib/library-registry";
import { siteDocsManifestSchema, type SiteDocsManifest } from "#src/lib/site-docs-schema";

const SIBLING_ROOT = path.resolve(process.cwd(), "..");
const REMOTE_CACHE_DIR = path.resolve(process.cwd(), ".cache/docs");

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

function parseCargoVersion(toml: string): string | null {
  const pkgMatch = toml.match(/\[(?:workspace\.)?package\][\s\S]*?^\s*version\s*=\s*"([^"]+)"/m);
  if (pkgMatch) return pkgMatch[1];
  const fallback = toml.match(/^\s*version\s*=\s*"(\d+\.\d+\.\d+[^"]*)"/m);
  return fallback ? fallback[1] : null;
}

async function readLocalText(filePath: string): Promise<string | null> {
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch {
    return null;
  }
}

async function fetchRemoteText(repo: string, ref: string, relPath: string): Promise<string | null> {
  const cachePath = path.join(REMOTE_CACHE_DIR, `${repo.replace("/", "__")}@${ref}`, relPath);
  const cached = await readLocalText(cachePath);
  if (cached !== null) return cached;

  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${relPath}`;
  const headers: Record<string, string> = { "user-agent": "supernsh-docs-loader" };
  if (process.env.GITHUB_TOKEN) {
    headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const res = await fetch(url, { headers });
    if (!res.ok) return null;
    const text = await res.text();
    await fs.mkdir(path.dirname(cachePath), { recursive: true });
    await fs.writeFile(cachePath, text, "utf-8");
    return text;
  } catch {
    return null;
  }
}

async function readRepoFile(lib: LibraryRegistryEntry, relPath: string): Promise<string | null> {
  if (process.env.DOCS_SOURCE !== "remote") {
    const localPath = path.join(SIBLING_ROOT, lib.localDir, relPath);
    const local = await readLocalText(localPath);
    if (local !== null) return local;
  }
  if (process.env.DOCS_ALLOW_REMOTE === "true" || process.env.CI === "true") {
    return fetchRemoteText(lib.repo, lib.branch, relPath);
  }
  return null;
}

export async function loadLibraryVersion(lib: LibraryRegistryEntry): Promise<string> {
  const cargo = await readRepoFile(lib, "Cargo.toml");
  if (cargo) {
    const parsed = parseCargoVersion(cargo);
    if (parsed) return parsed;
  }
  return lib.version;
}

export async function loadLibraryManifest(
  lib: LibraryRegistryEntry,
): Promise<SiteDocsManifest | null> {
  const raw = await readRepoFile(lib, "site-docs/docs.json");
  if (!raw) return null;
  const json: unknown = JSON.parse(raw);
  const result = siteDocsManifestSchema.safeParse(json);
  if (!result.success) {
    throw new Error(`Invalid site-docs/docs.json in ${lib.repo}: ${result.error.message}`);
  }
  return result.data;
}

export function fallbackFeatures(lib: LibraryRegistryEntry): readonly LibraryFeature[] {
  return [
    {
      title: `${lib.surface} contract`,
      body: `One typed interface across ${lib.targets.join(", ")} with zero platform glue boilerplate.`,
    },
    {
      title: "Memory test doubles",
      body: `Import ${lib.name}/memory in unit tests to simulate platform state without real hardware.`,
    },
    {
      title: "MIT licensed",
      body: "Small, auditable crate surface designed to compose cleanly with the rest of SuperNSH.",
    },
  ];
}

export function fallbackExamples(lib: LibraryRegistryEntry): readonly LibraryCodeSample[] {
  const ident = lib.slug.replace(/-/g, "_");
  const crateIdent = lib.name.replace(/-/g, "_");
  return [
    {
      label: "TSX",
      file: `src/screens/${lib.slug}.tsx`,
      lang: "typescript",
      code: `import { Text, View } from "nsh";
import * as ${ident} from "${lib.name}";

export function Example() {
  return (
    <View>
      <Text>${lib.name} ({Object.keys(${ident}).length} exports)</Text>
    </View>
  );
}`,
    },
    {
      label: "Rust",
      file: `src/${ident}.rs`,
      lang: "rust",
      code: `use ${crateIdent} as module;

pub fn check_ready() {
    let _ = std::any::type_name_of_val(&module::check);
}`,
    },
  ];
}

export async function loadLibraryExamples(
  lib: LibraryRegistryEntry,
  manifest: SiteDocsManifest | null,
): Promise<readonly LibraryCodeSample[]> {
  if (!manifest?.examples || manifest.examples.length === 0) {
    return fallbackExamples(lib);
  }
  const resolved: LibraryCodeSample[] = [];
  for (const ex of manifest.examples) {
    const code = await readRepoFile(lib, `site-docs/${ex.file}`);
    if (code === null) {
      throw new Error(`Missing snippet site-docs/${ex.file} in ${lib.repo}`);
    }
    resolved.push({
      label: ex.label,
      file: ex.displayFile,
      lang: ex.lang,
      code: code.trimEnd(),
    });
  }
  return resolved;
}

function stripLeadingH1(markdown: string): string {
  return markdown.replace(/^\s*#\s+[^\r\n]+\r?\n+/, "");
}

function rewriteRepoRelativeLinks(markdown: string, lib: LibraryRegistryEntry): string {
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
    source: "site-docs" | "readme" | "synthetic";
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
  ctx.store.set({
    id: opts.id,
    data,
    body: opts.body,
    rendered,
    digest: ctx.generateDigest(opts.body + JSON.stringify(data)),
  });
}

async function loadFromManifest(
  ctx: LoaderContext,
  lib: LibraryRegistryEntry,
  version: string,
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
      await storeMarkdownEntry(ctx, {
        id: `${lib.slug}/${item.slug}`,
        library: lib.slug,
        version,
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

async function loadFromReadmeFallback(
  ctx: LoaderContext,
  lib: LibraryRegistryEntry,
  version: string,
) {
  const readme = await readRepoFile(lib, "README.md");
  const body = readme
    ? rewriteRepoRelativeLinks(stripLeadingH1(readme), lib)
    : `## Installation\n\n\`\`\`bash\n${lib.install}\n\`\`\`\n\n${lib.tagline}`;
  await storeMarkdownEntry(ctx, {
    id: `${lib.slug}/overview`,
    library: lib.slug,
    version,
    slug: "overview",
    group: "Getting Started",
    tab: "get-started",
    order: 0,
    title: "Overview",
    summary: lib.tagline,
    lang: "both",
    editUrl: `https://github.com/${lib.repo}/blob/${lib.branch}/README.md`,
    source: readme ? "readme" : "synthetic",
    body,
  });
}

export function libraryDocsLoader(): Loader {
  return {
    name: "supernsh-multi-repo-docs-loader",
    async load(ctx) {
      ctx.store.clear();
      for (const lib of libraryRegistry) {
        const siteDocsDir = path.join(SIBLING_ROOT, lib.localDir, "site-docs");
        ctx.watcher?.add(siteDocsDir);
        const version = await loadLibraryVersion(lib);
        const manifest = await loadLibraryManifest(lib);
        if (manifest) {
          await loadFromManifest(ctx, lib, version, manifest);
        } else {
          await loadFromReadmeFallback(ctx, lib, version);
        }
      }
    },
  };
}
