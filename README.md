# supernsh

Started from the hmziq Astro boilerplate. The kit lives in `src/components/brand`. The build is plain files in `dist/`, deployed as a Cloudflare Worker with static assets.

## Quickstart

```sh
bun install
bun run dev
bun run build
bun run preview
```

## Deploy

```sh
bun run deploy
bun run deploy:preview
bun run deploy:dry
```

`cf` needs Node 22.23 or newer for its binary. Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the environment. The worker `supernsh` serves supernsh.dev (`cloudflare.config.ts`). To use a custom domain, attach it to the Worker in Cloudflare first. If the domain still points at a legacy Pages project, detach it there and delete the leftover CNAME record before deploying.

## Environment

Copy `.env.example` to `.env` and fill in what the site uses. Blank values stay off, and analytics stays off outside production unless `PUBLIC_ANALYTICS=true`.

## Languages

`project.inlang/settings.json` is the source of truth for locales. The standard pages (privacy, terms, contact, FAQ intro, 404) come in English, Arabic and Chinese from the brand kit; your own strings go in `messages/{locale}.json`.

## Published endpoints

The boilerplate ships `/sitemap-index.xml`, which points to `/sitemap-0.xml` (`/sitemap.xml` redirects to the index), `/robots.txt`, `/feed.xml`, `/llms.txt`, a markdown twin for each page (such as `/index.md` and `/about.md`), and a 404 page. Response headers live in `_headers` and redirects in `_redirects`.

## Before launch

Replace the placeholders: the example words in `src/lib/example.ts`, the social card `og.png`, and the Firebase config in the site config or `.env`. Pricing is opt-out: remove the pricing page and its nav and footer links if the site has nothing to price.

Migrating an existing site? See the [brand-migrate skill](https://github.com/hmziqrs/brand/blob/master/skills/brand-migrate/SKILL.md).
