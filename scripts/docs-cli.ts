import fs from "node:fs/promises";
import path from "node:path";
import { libraryIdentities, type LibraryIdentity } from "#src/lib/library-identity";
import { readPackageFacts } from "#src/lib/library-metadata";
import { createRepoFiles, pathExists, readOptionalFile, siblingRoot } from "#src/lib/repo-files";
import {
  checkManifest,
  manifestFiles,
  parseManifest,
  SITE_DOCS_SCHEMA_URL,
  siteDocsJsonSchema,
  siteDocsManifestSchema,
  type SiteDocsManifest,
} from "#src/lib/site-docs-schema";

const SCHEMA_FILE = path.resolve(import.meta.dirname, "../public/schemas/site-docs.v1.json");

type Result = { status: "manifest" | "readme" | "missing"; errors: string[] };

type RepoFiles = Awaited<ReturnType<typeof createRepoFiles>>;

async function validateLibrary(files: RepoFiles, lib: LibraryIdentity): Promise<Result> {
  if (!(await files.hasSource(lib))) return { status: "missing", errors: [] };
  const read = (file: string) => files.readRepoFile(lib, file);
  const raw = await read("site-docs/docs.json");
  if (raw === null) {
    const hasReadme = (await read("README.md")) !== null;
    return {
      status: "readme",
      errors: hasReadme ? [] : [`${lib.slug}: neither site-docs/docs.json nor README.md`],
    };
  }

  const label = `${lib.slug}/site-docs/docs.json`;
  let manifest: SiteDocsManifest;
  try {
    manifest = parseManifest(raw, label);
  } catch (error) {
    return { status: "manifest", errors: [(error as Error).message] };
  }
  const errors = checkManifest(manifest, lib.slug).map((message) => `${label}: ${message}`);
  for (const file of manifestFiles(manifest)) {
    if ((await read(`site-docs/${file}`)) === null) {
      errors.push(`${lib.slug}/site-docs/${file}: referenced file not found`);
    }
  }
  return { status: "manifest", errors };
}

async function schemaDrift(): Promise<string[]> {
  const published = await readOptionalFile(SCHEMA_FILE);
  const matches =
    published !== null &&
    JSON.stringify(JSON.parse(published)) === JSON.stringify(siteDocsJsonSchema());
  return matches ? [] : ["public/schemas/site-docs.v1.json is out of date: run bun scripts/docs-cli.ts schema"];
}

async function runValidate() {
  const errors = await schemaDrift();
  const slugs = libraryIdentities.map((lib) => lib.slug);
  for (const slug of new Set(slugs.filter((value, index) => slugs.indexOf(value) !== index))) {
    errors.push(`registry slug "${slug}" is used twice`);
  }

  const files = await createRepoFiles();
  const results = await Promise.all(libraryIdentities.map((lib) => validateLibrary(files, lib)));
  errors.push(...results.flatMap((result) => result.errors));
  if (errors.length > 0) {
    for (const error of errors) console.error(`ERROR: ${error}`);
    process.exit(1);
  }
  const count = (status: Result["status"]) => results.filter((result) => result.status === status).length;
  console.log(
    `Validated ${count("manifest")} site-docs manifests (${count("readme")} using README.md, ${count("missing")} without a checkout or remote access, not checked).`,
  );
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function runInit(slug: string, description?: string) {
  const lib = libraryIdentities.find((entry) => entry.slug === slug);
  if (!lib) fail(`Unknown library slug "${slug}". Check src/lib/library-identity.ts.`);

  const checkout = path.join(siblingRoot(), lib.localDir);
  if (!(await pathExists(checkout))) fail(`No checkout at ${checkout}.`);
  const siteDocs = path.join(checkout, "site-docs");
  const manifestPath = path.join(siteDocs, "docs.json");
  if (await pathExists(manifestPath)) fail(`${manifestPath} already exists.`);

  const facts = await readPackageFacts(
    (file) => readOptionalFile(path.join(checkout, file)),
    lib.repo,
  );
  const tagline = description ?? facts.description;
  const manifest = siteDocsManifestSchema.safeParse({
    $schema: SITE_DOCS_SCHEMA_URL,
    slug: lib.slug,
    name: facts.name ?? lib.slug,
    shortName: lib.slug
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" "),
    tagline,
    install: {},
    groups: [
      {
        label: "Getting Started",
        tab: "get-started",
        items: [{ slug: "overview", file: "overview.md", title: "Overview" }],
      },
    ],
  });
  if (!manifest.success) {
    fail(`No usable description found. Run: bun run docs:init ${slug} "<one sentence about the library>"`);
  }

  await fs.mkdir(siteDocs, { recursive: true });
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest.data, null, 2)}\n`, "utf-8");
  await fs.writeFile(
    path.join(siteDocs, "overview.md"),
    `---\ntitle: Overview\nsummary: ${tagline}\n---\n\n${tagline}\n`,
    { encoding: "utf-8", flag: "wx" },
  );
  console.log(
    `Initialized ${siteDocs}. Add surface, targets, install commands and pages from the source; this replaces the README on the hub.`,
  );
}

async function runSchema() {
  await fs.writeFile(SCHEMA_FILE, `${JSON.stringify(siteDocsJsonSchema(), null, 2)}\n`, "utf-8");
  console.log(`Wrote ${SCHEMA_FILE}`);
}

const [command, slug, description] = process.argv.slice(2);
if (command === "validate") {
  await runValidate();
} else if (command === "schema") {
  await runSchema();
} else if (command === "init" && slug) {
  await runInit(slug, description);
} else {
  fail(
    'Usage:\n  bun scripts/docs-cli.ts validate\n  bun scripts/docs-cli.ts schema\n  bun scripts/docs-cli.ts init <library-slug> ["<description>"]',
  );
}
