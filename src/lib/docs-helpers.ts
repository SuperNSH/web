import type { CollectionEntry } from "astro:content";
import type { DocsMenuGroup, DocsVersion } from "@hmziqrs/brand-core/docs-reference";
import {
  libraryDocHref,
  libraryHomeHref,
  LATEST_VERSION,
  publishedVersions,
  type LibraryRegistryEntry,
} from "#src/lib/library-registry";

export type LibraryDocEntry = CollectionEntry<"libraryDocs">;

export function docsForLibrary(
  allDocs: readonly LibraryDocEntry[],
  slug: string,
): LibraryDocEntry[] {
  return allDocs
    .filter((entry) => entry.data.library === slug)
    .sort((a, b) => a.data.order - b.data.order);
}

export function buildDocsMenu(docs: readonly LibraryDocEntry[]): DocsMenuGroup[] {
  const groups = new Map<string, LibraryDocEntry[]>();
  for (const entry of docs) {
    const list = groups.get(entry.data.group) ?? [];
    list.push(entry);
    groups.set(entry.data.group, list);
  }
  return [...groups.entries()].map(([group, entries]) => ({
    group,
    pages: entries.map((entry) => ({
      title: entry.data.title,
      slug: entry.data.slug,
      badge: entry.data.badge,
    })),
  }));
}

export function buildDocsVersions(
  lib: LibraryRegistryEntry,
  release: string,
  current: string,
): DocsVersion[] {
  return publishedVersions.map((version) => ({
    label: version === LATEST_VERSION ? `latest (v${release})` : version,
    href: libraryDocHref(lib.slug, "overview", version),
    current: version === current,
  }));
}

export function buildDocNeighbors(
  lib: LibraryRegistryEntry,
  docs: readonly LibraryDocEntry[],
  currentSlug: string,
  version?: string,
) {
  const idx = docs.findIndex((entry) => entry.data.slug === currentSlug);
  const prevEntry = idx > 0 ? docs[idx - 1] : undefined;
  const nextEntry = idx >= 0 && idx < docs.length - 1 ? docs[idx + 1] : undefined;
  return {
    prev: prevEntry
      ? { title: prevEntry.data.title, href: libraryDocHref(lib.slug, prevEntry.data.slug, version) }
      : undefined,
    next: nextEntry
      ? { title: nextEntry.data.title, href: libraryDocHref(lib.slug, nextEntry.data.slug, version) }
      : undefined,
  };
}

export interface LibrarySubNavItem {
  value: string;
  label: string;
  href: string;
}

export function buildLibrarySubNav(
  lib: LibraryRegistryEntry,
  docs: readonly LibraryDocEntry[],
  version?: string,
): LibrarySubNavItem[] {
  const items: LibrarySubNavItem[] = [
    { value: "home", label: "Home", href: libraryHomeHref(lib.slug, version) },
  ];
  const tabDefs: readonly { tab: LibraryDocEntry["data"]["tab"]; label: string }[] = [
    { tab: "get-started", label: "Getting Started" },
    { tab: "guides", label: "Guides" },
    { tab: "examples", label: "Examples" },
    { tab: "api", label: "API" },
  ];
  for (const def of tabDefs) {
    const first = docs.find((entry) => entry.data.tab === def.tab);
    if (first) {
      items.push({
        value: def.tab,
        label: def.label,
        href: libraryDocHref(lib.slug, first.data.slug, version),
      });
    }
  }
  return items;
}
