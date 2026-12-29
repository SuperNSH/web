import { feedItems, rssFeed } from "@hmziqrs/brand-core/feed";
import site from "#src/site";
import { baseLocale, siteIndex } from "#src/lib/site-index";

export async function rssFor(locale: string): Promise<string> {
  return rssFeed(
    {
      title: `${site.name} blog`,
      link: `${site.url}/blog/`,
      description: site.description,
      language: locale || baseLocale,
      locale: locale || baseLocale,
      selfUrl: "/feed.xml",
      author: site.author?.name,
    },
    feedItems(await siteIndex(), { locale: locale || baseLocale, site }),
  );
}
