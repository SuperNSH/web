import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { libraryDocsLoader } from "#src/lib/docs-loader";

const libraryDocs = defineCollection({
  loader: libraryDocsLoader(),
  schema: z.object({
    library: z.string(),
    version: z.string(),
    slug: z.string(),
    group: z.string(),
    tab: z.enum(["get-started", "guides", "examples", "api"]),
    order: z.number(),
    title: z.string(),
    summary: z.string(),
    lang: z.enum(["rust", "tsx", "both"]),
    badge: z.string().optional(),
    editUrl: z.string(),
    source: z.enum(["site-docs", "readme", "synthetic"]),
  }),
});

export const collections = { libraryDocs };
