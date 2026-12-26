import { z } from "astro/zod";

export const siteDocsExampleSchema = z.object({
  label: z.string().min(1),
  file: z.string().min(1),
  displayFile: z.string().min(1),
  lang: z.enum(["typescript", "rust", "bash", "json", "toml", "text"]),
});

export const siteDocsItemSchema = z.object({
  slug: z.string().min(1),
  file: z.string().min(1),
  title: z.string().min(1),
  lang: z.enum(["rust", "tsx", "both"]).optional(),
  badge: z.string().optional(),
});

export const siteDocsGroupSchema = z.object({
  label: z.string().min(1),
  tab: z.enum(["get-started", "guides", "examples", "api"]),
  items: z.array(siteDocsItemSchema).min(1),
});

export const siteDocsManifestSchema = z.object({
  $schema: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  shortName: z.string().min(1),
  tagline: z.string().min(10),
  surface: z.enum(["Rust + TSX", "Rust + CLI", "Rust", "TSX", "CLI", "Template"]),
  install: z.object({
    tsx: z.string().min(1).optional(),
    rust: z.string().min(1).optional(),
  }),
  targets: z.array(z.enum(["macOS", "iOS", "Android", "Windows", "Linux", "Web"])).min(1),
  features: z
    .array(
      z.object({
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
