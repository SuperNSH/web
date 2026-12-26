import { existsSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SITE_ORIGIN = "https://supernsh.dev";
const DIST = join(import.meta.dir, "..", "dist");

interface Page {
  ids: Set<string>;
  links: string[];
}

const parsed = new Map<string, Page>();

function parse(file: string): Page {
  const cached = parsed.get(file);
  if (cached) return cached;
  const page: Page = { ids: new Set(), links: [] };
  const collect = (attribute: string) => ({
    element(element: HTMLRewriterTypes.Element) {
      const value = element.getAttribute(attribute);
      if (value !== null) page.links.push(value.replaceAll("&amp;", "&"));
    },
  });
  new HTMLRewriter()
    .on("[id]", { element: (element) => void page.ids.add(element.getAttribute("id") ?? "") })
    .on("a[name]", { element: (element) => void page.ids.add(element.getAttribute("name") ?? "") })
    .on("a[href], link[href], area[href]", collect("href"))
    .on("img[src], script[src], source[src], video[src]", collect("src"))
    .transform(readFileSync(file, "utf8"));
  parsed.set(file, page);
  return page;
}

function readRedirects(): Map<string, string> {
  const file = join(DIST, "_redirects");
  if (!existsSync(file)) throw new Error("dist/_redirects is missing: run bun run build first");
  return new Map(
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.startsWith("/"))
      .map((line) => line.split(/\s+/))
      .map(([from = "", to = ""]) => [from, to]),
  );
}

const redirects = readRedirects();

const isFile = (path: string) => existsSync(path) && statSync(path).isFile();

function resolve(pathname: string, seen = new Set<string>()): string | undefined {
  const target = redirects.get(pathname);
  if (target !== undefined) {
    if (seen.has(pathname)) return undefined;
    seen.add(pathname);
    return resolve(new URL(target, SITE_ORIGIN).pathname, seen);
  }
  const path = join(DIST, decodeURIComponent(pathname));
  if (!pathname.endsWith("/") && isFile(path)) return path;
  const index = join(path, "index.html");
  return isFile(index) ? index : undefined;
}

function urlOf(file: string): string {
  return `/${relative(DIST, file).replace(/index\.html$/, "")}`;
}

const broken: string[] = [];
let checked = 0;

function check(from: string, link: string): void {
  const url = new URL(link, new URL(from, SITE_ORIGIN));
  if (url.origin !== SITE_ORIGIN) return;
  checked += 1;
  const target = resolve(url.pathname);
  if (!target) {
    broken.push(`${from} -> ${link}`);
    return;
  }
  const anchor = decodeURIComponent(url.hash.slice(1));
  if (anchor && anchor !== "top" && target.endsWith(".html") && !parse(target).ids.has(anchor)) {
    broken.push(`${from} -> ${link} (no anchor)`);
  }
}

const pages = [...new Bun.Glob("**/*.html").scanSync({ cwd: DIST, absolute: true })];
for (const file of pages) {
  const from = urlOf(file);
  for (const link of parse(file).links) check(from, link);
}
for (const [from, to] of redirects) check(from, to);

for (const line of broken) console.error(line);
console.log(`${pages.length} pages, ${checked} internal links, ${broken.length} broken`);
if (broken.length > 0) process.exit(1);
