import { readdirSync } from "node:fs";
import { join } from "node:path";

const BUILD_OUTPUT_DIRS = ["_astro", "pagefind"];

export function reservedSlugs(root = process.cwd()): Set<string> {
  const pages = readdirSync(join(root, "src/pages"))
    .filter((name) => !name.startsWith("["))
    .map((name) => name.replace(/\.(astro|ts|js|md|mdx)$/, ""))
    .filter((name) => name !== "index");
  return new Set([...pages, ...readdirSync(join(root, "public")), ...BUILD_OUTPUT_DIRS]);
}

export function assertNoSlugCollisions(slugs: readonly string[], reserved = reservedSlugs()): void {
  const taken = slugs.filter((slug) => reserved.has(slug));
  if (taken.length > 0) {
    throw new Error(`library slug collides with a top-level route: ${taken.join(", ")}`);
  }
}
