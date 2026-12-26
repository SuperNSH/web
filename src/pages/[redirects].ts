import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { docsForLibrary } from "#src/lib/docs-helpers";
import { libraryRegistry } from "#src/lib/library-registry";
import { redirectsFile } from "#src/lib/redirects";

export const prerender = true;

export function getStaticPaths() {
  return [{ params: { redirects: "_redirects" } }];
}

export const GET: APIRoute = async () => {
  const allDocs = await getCollection("libraryDocs");
  return new Response(
    redirectsFile(
      libraryRegistry.map((lib) => ({
        slug: lib.slug,
        firstDoc: docsForLibrary(allDocs, lib.slug)[0]?.data.slug,
      })),
    ),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
};
