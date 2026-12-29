import type { APIRoute } from "astro";
import { ogPng } from "#src/lib/og";
import { siteIndex } from "#src/lib/site-index";

export const prerender = true;

export const GET: APIRoute = async () => {
  const home = (await siteIndex()).find((entry) => entry.path === "/");
  return new Response(new Uint8Array(await ogPng(home ?? null)), { headers: { "content-type": "image/png" } });
};
