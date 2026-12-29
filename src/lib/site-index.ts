import { getCollection } from "astro:content";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { twinEntries, type TwinEntry } from "@hmziqrs/brand-core/twins";
import { baseLocale, locales } from "$paraglide/runtime.js";
import changelogMarkdown from "#root/CHANGELOG.md?raw";
import { blogPosts } from "#src/lib/blog";
import { postMarkdown } from "#src/lib/blog-markdown";
import { communityChannels } from "#src/lib/community";
import { docsForLibrary } from "#src/lib/docs-helpers";
import { landing } from "#src/lib/landing";
import { libraryMarkdown } from "#src/lib/library-markdown";
import {
  catalogCount,
  librariesByCategory,
  libraryCategories,
  libraryDocHref,
  libraryHomeHref,
  loadLibraries,
} from "#src/lib/library-registry";

export { baseLocale, locales };

const slugOf = (path: string) => path.replace(/^\/+|\/+$/g, "");

function page(path: string, title: string, description: string, body: string): SiteEntry {
  return { slug: slugOf(path), kind: "page", title, description, path, locales, body };
}

function catalogMarkdown(): string {
  return libraryCategories
    .map((category) =>
      [
        `## ${category.label}`,
        librariesByCategory(category.id)
          .map((lib) => `- [${lib.name}](${libraryHomeHref(lib.slug)}): ${lib.tagline}`)
          .join("\n"),
      ].join("\n\n"),
    )
    .join("\n\n");
}

function pageEntries(): SiteEntry[] {
  const catalog = catalogMarkdown();
  return [
    page("/", landing.hero.title, landing.head.description, catalog),
    page(
      "/libraries/",
      "All libraries",
      `Browse ${catalogCount("MIT-licensed libraries")} for Native Shell apps in one docs hub.`,
      catalog,
    ),
    page(
      "/blog/",
      "Blog",
      "Release notes, architecture essays and guides from supernsh.",
      blogPosts.map((post) => `- [${post.title}](/blog/${post.slug}/): ${post.summary}`).join("\n"),
    ),
    page(
      "/community/",
      "Community",
      "supernsh on GitHub: the library repositories, their issues, and the starter app.",
      communityChannels.map((channel) => `- [${channel.label}](${channel.href}): ${channel.summary}`).join("\n"),
    ),
    page(
      "/changelog/",
      "Changelog",
      "Every release of the supernsh site, newest first.",
      changelogMarkdown.replace(/^#\s+[^\n]+\n+/, ""),
    ),
  ];
}

function postEntries(): SiteEntry[] {
  return blogPosts.map((post) => ({
    slug: `blog/${post.slug}`,
    kind: "blog",
    title: post.title,
    description: post.summary,
    path: `/blog/${post.slug}/`,
    locales,
    body: postMarkdown(post),
    date: post.date,
    topic: post.topic,
    section: "Blog",
    tags: post.tags,
  }));
}

async function libraryEntries(): Promise<SiteEntry[]> {
  const [libraries, allDocs] = await Promise.all([loadLibraries(), getCollection("libraryDocs")]);
  return libraries.flatMap((lib) => {
    const docs = docsForLibrary(allDocs, lib.slug);
    const home = libraryHomeHref(lib.slug);
    return [
      {
        slug: slugOf(home),
        kind: "docs",
        title: lib.name,
        description: lib.tagline,
        path: home,
        locales,
        section: lib.name,
        order: 0,
        body: libraryMarkdown(
          lib,
          docs.map((doc) => ({ slug: doc.data.slug, title: doc.data.title })),
        ),
      },
      ...docs.map((doc, index) => {
        const path = libraryDocHref(lib.slug, doc.data.slug);
        return {
          slug: slugOf(path),
          kind: "docs",
          title: doc.data.title,
          description: doc.data.summary,
          path,
          locales,
          section: lib.name,
          order: index + 1,
          body: doc.body ?? "",
        };
      }),
    ];
  });
}

let entries: Promise<readonly SiteEntry[]> | undefined;
let twins: Promise<readonly TwinEntry[]> | undefined;
let twinsByPath: Promise<ReadonlyMap<string, TwinEntry>> | undefined;

async function buildSiteIndex(): Promise<readonly SiteEntry[]> {
  await loadLibraries();
  return [...pageEntries(), ...postEntries(), ...(await libraryEntries())];
}

export function siteIndex(): Promise<readonly SiteEntry[]> {
  if (import.meta.env.DEV) return buildSiteIndex();
  entries ??= buildSiteIndex();
  return entries;
}

export function siteTwins(): Promise<readonly TwinEntry[]> {
  twins ??= siteIndex().then((list) => twinEntries({ entries: list, baseLocale }));
  return twins;
}

export async function twinForPath(pathname: string): Promise<TwinEntry | undefined> {
  twinsByPath ??= siteTwins().then((list) => new Map(list.map((twin) => [slugOf(twin.path), twin])));
  return (await twinsByPath).get(slugOf(pathname));
}
