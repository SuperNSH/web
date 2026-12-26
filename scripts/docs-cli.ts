import fs from "node:fs/promises";
import path from "node:path";
import { libraryRegistry, type LibraryRegistryEntry } from "../src/lib/library-registry";

const SIBLING_ROOT = path.resolve(process.cwd(), "..");
const SCHEMA_URL = "https://supernsh.dev/schemas/site-docs.v1.json";

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function validateManifestObject(raw: unknown, label: string): string[] {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") return [`${label}: root must be an object`];
  const obj = raw as Record<string, unknown>;
  const required = ["slug", "name", "shortName", "tagline", "surface", "install", "targets", "groups"];
  for (const key of required) {
    if (!(key in obj)) errors.push(`${label}: missing required field "${key}"`);
  }
  if ("version" in obj) {
    errors.push(`${label}: remove "version" from docs.json (auto-read from Cargo.toml)`);
  }
  if (!Array.isArray(obj.groups) || obj.groups.length === 0) {
    errors.push(`${label}: "groups" must be a non-empty array`);
  }
  return errors;
}

async function validateLibrary(lib: LibraryRegistryEntry): Promise<{ status: "ok" | "skip" | "fail"; errors: string[] }> {
  const siteDocsDir = path.join(SIBLING_ROOT, lib.localDir, "site-docs");
  const manifestPath = path.join(siteDocsDir, "docs.json");
  if (!(await fileExists(manifestPath))) {
    return { status: "skip", errors: [] };
  }

  const errors: string[] = [];
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(await fs.readFile(manifestPath, "utf-8")) as Record<string, unknown>;
  } catch (err) {
    return { status: "fail", errors: [`${lib.slug}/site-docs/docs.json: invalid JSON (${String(err)})`] };
  }

  errors.push(...validateManifestObject(parsed, `${lib.slug}/site-docs/docs.json`));

  const examples = Array.isArray(parsed.examples) ? parsed.examples : [];
  for (const ex of examples) {
    const item = ex as { file?: string; code?: string };
    if (item.code) {
      errors.push(`${lib.slug}/site-docs/docs.json: inline "code" is banned; use "file": "snippets/..."`);
    }
    if (item.file && !(await fileExists(path.join(siteDocsDir, item.file)))) {
      errors.push(`${lib.slug}/site-docs/${item.file}: referenced snippet file not found`);
    }
  }

  const groups = Array.isArray(parsed.groups) ? parsed.groups : [];
  for (const group of groups) {
    const g = group as { items?: { file?: string }[] };
    for (const item of g.items ?? []) {
      if (item.file && !(await fileExists(path.join(siteDocsDir, item.file)))) {
        errors.push(`${lib.slug}/site-docs/${item.file}: referenced markdown file not found`);
      }
    }
  }

  return { status: errors.length === 0 ? "ok" : "fail", errors };
}

async function runValidate() {
  let okCount = 0;
  let skipCount = 0;
  const allErrors: string[] = [];

  for (const lib of libraryRegistry) {
    const res = await validateLibrary(lib);
    if (res.status === "ok") okCount += 1;
    if (res.status === "skip") skipCount += 1;
    allErrors.push(...res.errors);
  }

  if (allErrors.length > 0) {
    for (const err of allErrors) console.error(`ERROR: ${err}`);
    process.exit(1);
  }
  console.log(`Validated ${okCount} site-docs manifests (${skipCount} using README.md fallback).`);
}

async function runInit(slug: string) {
  const lib = libraryRegistry.find((entry) => entry.slug === slug);
  if (!lib) {
    console.error(`Unknown library slug "${slug}". Check src/lib/library-registry.ts.`);
    process.exit(1);
  }

  const siteDocsDir = path.join(SIBLING_ROOT, lib.localDir, "site-docs");
  const manifestPath = path.join(siteDocsDir, "docs.json");
  if (await fileExists(manifestPath)) {
    console.error(`${manifestPath} already exists.`);
    process.exit(1);
  }

  await fs.mkdir(path.join(siteDocsDir, "snippets"), { recursive: true });
  await fs.mkdir(path.join(siteDocsDir, "guides"), { recursive: true });
  await fs.mkdir(path.join(siteDocsDir, "examples"), { recursive: true });
  await fs.mkdir(path.join(siteDocsDir, "api"), { recursive: true });

  const ident = lib.slug.replace(/-/g, "_");
  const manifest = {
    $schema: SCHEMA_URL,
    slug: lib.slug,
    name: lib.name,
    shortName: lib.shortName,
    tagline: lib.tagline,
    surface: lib.surface,
    install: { tsx: lib.install, rust: `cargo add ${lib.name}` },
    targets: lib.targets,
    features: [
      { title: `${lib.surface} contract`, body: lib.tagline },
      { title: "Memory test doubles", body: `Import ${lib.name}/memory in unit tests without hardware.` },
      { title: "MIT licensed", body: "Small, auditable crate surface built for Native Shell." },
    ],
    examples: [
      { label: "TSX", file: "snippets/hero.tsx", displayFile: `src/screens/${lib.slug}.tsx`, lang: "typescript" },
      { label: "Rust", file: "snippets/hero.rs", displayFile: `src/${ident}.rs`, lang: "rust" },
    ],
    groups: [
      { label: "Getting Started", tab: "get-started", items: [{ slug: "overview", file: "overview.md", title: "Overview & Installation", lang: "both" }] },
      { label: "Guides", tab: "guides", items: [{ slug: "guides/usage", file: "guides/usage.md", title: "Usage Guide", lang: "both" }] },
      { label: "Examples", tab: "examples", items: [{ slug: "examples/basic", file: "examples/basic.md", title: "Basic Example", lang: "tsx" }] },
      { label: "API Reference", tab: "api", items: [{ slug: "api/reference", file: "api/reference.md", title: "Rust & TSX API", lang: "both" }] },
    ],
  };

  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
  await fs.writeFile(
    path.join(siteDocsDir, "snippets/hero.tsx"),
    `import { Text, View } from "nsh";\nimport * as ${ident} from "${lib.name}";\n\nexport function Example() {\n  return (\n    <View>\n      <Text>${lib.name} ({Object.keys(${ident}).length} exports)</Text>\n    </View>\n  );\n}\n`,
    "utf-8",
  );
  await fs.writeFile(
    path.join(siteDocsDir, "snippets/hero.rs"),
    `use ${lib.name.replace(/-/g, "_")} as module;\n\npub fn ready() {\n    let _ = std::any::type_name_of_val(&module::ready);\n}\n`,
    "utf-8",
  );
  await fs.writeFile(
    path.join(siteDocsDir, "overview.md"),
    `---\ntitle: Overview & Installation\nsummary: ${lib.tagline}\n---\n\n## Installation\n\n\`\`\`bash\n${lib.install}\n\`\`\`\n`,
    "utf-8",
  );
  await fs.writeFile(
    path.join(siteDocsDir, "guides/usage.md"),
    `---\ntitle: Usage Guide\nsummary: Core workflows for ${lib.name}.\n---\n\n## Core Workflow\n\nDocument the main ${lib.name} workflow here.\n`,
    "utf-8",
  );
  await fs.writeFile(
    path.join(siteDocsDir, "examples/basic.md"),
    `---\ntitle: Basic Example\nsummary: Minimal example using ${lib.name}.\n---\n\n## Minimal Screen\n\nAdd a runnable example for ${lib.name} here.\n`,
    "utf-8",
  );
  await fs.writeFile(
    path.join(siteDocsDir, "api/reference.md"),
    `---\ntitle: Rust & TSX API\nsummary: Public exports for ${lib.name}.\n---\n\n## Exports\n\nDocument Rust and TSX exports for ${lib.name} here.\n`,
    "utf-8",
  );
  console.log(`Initialized ${siteDocsDir}`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === "validate") {
  await runValidate();
} else if (cmd === "init" && arg) {
  await runInit(arg);
} else {
  console.log("Usage:\n  bun scripts/docs-cli.ts validate\n  bun scripts/docs-cli.ts init <library-slug>");
  process.exit(1);
}
