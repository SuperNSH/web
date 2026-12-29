import type { APIRoute } from "astro";
import { llmsSectionsFromIndex, llmsText } from "@hmziqrs/brand-core/llms";
import site from "#src/site";
import { baseLocale, siteIndex } from "#src/lib/site-index";

export const prerender = true;

export const GET: APIRoute = async () =>
  new Response(
    llmsText({
      name: site.name,
      description: site.description,
      url: site.url,
      trailingSlash: site.trailingSlash,
      sections: [
        { title: "Install", note: site.footer.command },
        ...llmsSectionsFromIndex({ entries: await siteIndex(), baseLocale }, { locale: baseLocale }),
      ],
    }),
    { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } },
  );
