import type { APIRoute } from "astro";
import { ogPathFor } from "@hmziqrs/brand-core/og";
import type { SiteEntry } from "@hmziqrs/brand-core/site-index";
import { ogPng } from "#src/lib/og";
import { siteIndex } from "#src/lib/site-index";

export const prerender = true;

export async function getStaticPaths() {
  return (await siteIndex())
    .filter((entry) => entry.path !== "/")
    .map((entry) => ({
      params: { slug: ogPathFor(entry.path).replace(/^\/og\/|\.png$/g, "") },
      props: { entry },
    }));
}

export const GET: APIRoute<{ entry: SiteEntry }> = async ({ props: { entry } }) => {
  const title =
    entry.kind === "docs" && entry.section !== entry.title ? `${entry.section}: ${entry.title}` : entry.title;
  return new Response(new Uint8Array(await ogPng({ ...entry, title })), { headers: { "content-type": "image/png" } });
};
