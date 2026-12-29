import { libraryDocHref, libraryHomeHref } from "#src/lib/library-registry";

export interface RedirectLibrary {
  slug: string;
  firstDoc?: string;
}

export const MAX_STATIC_REDIRECTS = 2000;

const FIXED_RULES = [
  "/sitemap.xml /sitemap-index.xml 301",
  "/blog/one-domain-for-forty-libraries/ /blog/one-domain-for-every-library/ 301",
  "/blog/widget-tree-ir-six-targets/ /blog/one-widget-tree-native-renderers/ 301",
  "/query/latest/docs/api/rust-and-tsx/ /query/latest/docs/api/tsx/ 301",
  "/query/latest/docs/guides/queries-and-mutations/ /query/latest/docs/guides/fetching-data/ 301",
];

export function redirectsFile(libraries: readonly RedirectLibrary[]): string {
  const rules = libraries.flatMap(({ slug, firstDoc }) => {
    const home = libraryHomeHref(slug);
    const forms = (from: string, to: string) => [`${from} ${to} 302`, `${from}/ ${to} 302`];
    return [...forms(`/${slug}`, home), ...(firstDoc ? forms(`${home}docs`, libraryDocHref(slug, firstDoc)) : [])];
  });
  const all = [...FIXED_RULES, ...rules];
  if (all.length > MAX_STATIC_REDIRECTS) {
    throw new Error(`${all.length} redirect rules exceed the limit of ${MAX_STATIC_REDIRECTS}`);
  }
  return `${all.join("\n")}\n`;
}
