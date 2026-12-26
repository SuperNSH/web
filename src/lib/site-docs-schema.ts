import { z } from "astro/zod";

export const siteDocsExampleSchema = z.strictObject({
  label: z.string().min(1),
  file: z.string().min(1),
  displayFile: z.string().min(1),
  lang: z.enum(["typescript", "rust", "bash", "json", "toml", "text"]),
});

export const siteDocsItemSchema = z.strictObject({
  slug: z.string().min(1),
  file: z.string().min(1),
  title: z.string().min(1),
  lang: z.enum(["rust", "tsx", "both"]).optional(),
  badge: z.string().optional(),
});

export const siteDocsGroupSchema = z.strictObject({
  label: z.string().min(1),
  tab: z.enum(["get-started", "guides", "examples", "api"]),
  items: z.array(siteDocsItemSchema).min(1),
});

export const siteDocsManifestSchema = z.strictObject({
  $schema: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  shortName: z.string().min(1),
  tagline: z.string().min(10),
  surface: z.enum(["Rust + TSX", "Rust + CLI", "Rust", "TSX", "CLI", "Template"]).optional(),
  install: z.strictObject({
    tsx: z.string().min(1).optional(),
    rust: z.string().min(1).optional(),
    cli: z.string().min(1).optional(),
  }),
  targets: z
    .array(z.enum(["macOS", "iOS", "Android", "Windows", "Linux", "Web"]))
    .optional(),
  features: z
    .array(
      z.strictObject({
        title: z.string().min(1),
        body: z.string().min(1),
      }),
    )
    .max(6)
    .optional(),
  examples: z.array(siteDocsExampleSchema).min(1).optional(),
  groups: z.array(siteDocsGroupSchema).min(1),
});

export type SiteDocsManifest = z.infer<typeof siteDocsManifestSchema>;
export type SiteDocsExampleRef = z.infer<typeof siteDocsExampleSchema>;
export type SiteDocsItem = z.infer<typeof siteDocsItemSchema>;
export type SiteDocsGroup = z.infer<typeof siteDocsGroupSchema>;

export const SITE_DOCS_SCHEMA_URL = "https://supernsh.dev/schemas/site-docs.v1.json";

export function siteDocsJsonSchema(): Record<string, unknown> {
  const { $schema, ...shape } = z.toJSONSchema(siteDocsManifestSchema);
  return {
    $schema,
    $id: SITE_DOCS_SCHEMA_URL,
    title: "supernsh Site Docs Manifest (v1)",
    description: "Public documentation manifest for a supernsh library repository.",
    ...shape,
  };
}

export function parseManifest(raw: string, label: string): SiteDocsManifest {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${String(error)}`);
  }
  const result = siteDocsManifestSchema.safeParse(json);
  if (!result.success) throw new Error(`Invalid ${label}: ${z.prettifyError(result.error)}`);
  return result.data;
}

export function manifestFiles(manifest: SiteDocsManifest): string[] {
  return [
    ...(manifest.examples ?? []).map((example) => example.file),
    ...manifest.groups.flatMap((group) => group.items.map((item) => item.file)),
  ];
}

export function checkManifest(manifest: SiteDocsManifest, expectedSlug: string): string[] {
  const errors: string[] = [];
  if (manifest.slug !== expectedSlug) {
    errors.push(`slug "${manifest.slug}" does not match the registry slug "${expectedSlug}"`);
  }
  const seen = new Set<string>();
  for (const item of manifest.groups.flatMap((group) => group.items)) {
    if (seen.has(item.slug)) errors.push(`page slug "${item.slug}" is used twice`);
    seen.add(item.slug);
  }
  for (const file of manifestFiles(manifest)) {
    if (file.startsWith("/") || file.split("/").includes("..")) {
      errors.push(`file "${file}" must stay inside site-docs`);
    }
  }
  return errors;
}
