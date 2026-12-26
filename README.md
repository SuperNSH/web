# supernsh

The docs hub for the supernsh libraries, built with Astro. The brand kit lives in `src/components/brand`. The build is plain files in `dist/`, deployed as a Cloudflare Worker with static assets.

## Quickstart

```sh
bun install
bun run dev
bun run build
bun run preview
```

## Library docs

The registry in `src/lib/library-identity.ts` holds only each library's slug, repository, branch and grouping. Everything else is read from the library itself:

- version: `Cargo.toml`, or `nsh.json` when there is no `Cargo.toml`
- name, tagline, surface, install commands, targets, features and code samples: `site-docs/docs.json`
- without a `docs.json`: the name and description from `Cargo.toml` or `nsh.json`, and the README as the only docs page

By default the build reads the checkouts next to this folder (`../<library>`). The build fails if a library has neither a manifest nor a README, if a manifest is invalid, or if a referenced file is missing.

| Variable | Effect |
|---|---|
| `DOCS_SIBLING_ROOT` | Read checkouts from this folder instead of `..`. |
| `DOCS_ALLOW_REMOTE=true` | Fetch a library from GitHub when it has no local checkout. `CI=true` does the same. |
| `DOCS_SOURCE=remote` | Ignore local checkouts and fetch every library from GitHub. |
| `GITHUB_TOKEN` | Raises the GitHub API rate limit. It is sent to `github.com` hosts only, never to `raw.githubusercontent.com`, so private repositories need a local checkout. |

Remote builds resolve each branch to a commit once, then fetch files at that commit and cache them in `.cache/docs`. Network errors, 429 and 5xx responses are retried with backoff. A 404 means the file does not exist. Any other failure stops the build. Without a token GitHub allows 60 API requests an hour, and a remote build uses one per library.

`bun run dev` reloads when `site-docs/`, `README.md`, `Cargo.toml`, `nsh.json` or `package.json` changes in a checkout.

```sh
bun run docs:validate
bun run docs:init <library>
bun scripts/docs-cli.ts schema
bun test tests
```

`docs:validate` checks every local manifest and that `public/schemas/site-docs.v1.json` matches the schema in `src/lib/site-docs-schema.ts`. `schema` rewrites that file.

## Deploy

```sh
bun run deploy
bun run deploy:preview
bun run deploy:dry
```

`cf` needs Node 22.23 or newer for its binary. Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the environment. The worker `supernsh` serves supernsh.dev (`cloudflare.config.ts`). To use a custom domain, attach it to the Worker in Cloudflare first. If the domain still points at a legacy Pages project, detach it there and delete the leftover CNAME record before deploying.

## Environment

Copy `.env.example` to `.env` and fill in what the site uses. Blank values stay off, and analytics stays off outside production unless `PUBLIC_ANALYTICS=true`.

## Published endpoints

The site ships `/sitemap-index.xml`, which points to `/sitemap-0.xml` (`/sitemap.xml` redirects to the index), `/robots.txt` and a 404 page. Response headers live in `public/_headers`. Redirects are generated into `dist/_redirects` by `src/lib/redirects.ts`. `bun run build` also writes the Pagefind search index, so search does not work in `bun run dev`.
