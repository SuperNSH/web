import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { localizedSitemap } from "@hmziqrs/brand-core/i18n/routing";
import { baseLocale, locales } from "$paraglide/runtime.js";
import site from "#src/site";
import { blogPosts } from "#src/lib/blog";
import { libraryDocHref, libraryHomeHref, libraryRegistry } from "#src/lib/library-registry";

export const prerender = true;

export const GET: APIRoute = async () => {
  const allDocs = await getCollection("libraryDocs");
  const staticPaths = [
    "/",
    "/libraries/",
    "/blog/",
    "/community/",
    ...blogPosts.map((post) => `/blog/${post.slug}/`),
    ...libraryRegistry.map((lib) => libraryHomeHref(lib.slug)),
    ...allDocs.map((entry) => libraryDocHref(entry.data.library, entry.data.slug)),
  ];

  const xml = localizedSitemap(
    staticPaths.map((path) => ({ path, locales: ["en"] })),
    locales,
    {
      url: site.url,
      baseLocale,
      basePath: site.basePath,
      trailingSlash: site.trailingSlash,
    },
  );
  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
};
