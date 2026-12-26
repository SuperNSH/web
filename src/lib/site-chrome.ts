import { localizedChrome, localizedHrefFor } from "@hmziqrs/brand-core/i18n/routing";
import { baseLocale, getLocale, locales } from "$paraglide/runtime.js";
import site from "#src/site";

type LocaleLocals = { locale?: string };

export function siteGo(locals: LocaleLocals) {
  const locale = locals.locale ?? getLocale();
  const localize = localizedHrefFor(locale, {
    locales,
    baseLocale,
    basePath: site.basePath,
    trailingSlash: site.trailingSlash,
  });
  return (href: string) => (/^https?:\/\//.test(href) ? href : localize(href));
}

export function siteChrome(locals: LocaleLocals) {
  const go = siteGo(locals);
  const { nav, footer } = localizedChrome(site, go);
  const links = nav.links.map((link) => (link.href?.includes("#") ? { ...link, current: false } : link));
  return { go, nav: { ...nav, links }, footer };
}
