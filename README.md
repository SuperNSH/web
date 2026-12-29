# supernsh

The docs hub for the supernsh libraries, built with Astro. The look comes from the published `@hmziqrs/brand-*` packages, with a few local changes in `patches/` that `BRAND-UPSTREAM.md` explains. The build is plain files in `dist/`, deployed as a Cloudflare Worker with static assets.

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

| Variable                 | Effect                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DOCS_SIBLING_ROOT`      | Read checkouts from this folder instead of `..`.                                                                                                              |
| `DOCS_ALLOW_REMOTE=true` | Fetch a library from GitHub when it has no local checkout. `CI=true` does the same.                                                                           |
| `DOCS_SOURCE=remote`     | Ignore local checkouts and fetch every library from GitHub.                                                                                                   |
| `DOCS_COMMITS`           | A JSON file of `owner/repo@branch` to commit. Listed libraries are fetched at that commit. CI writes it.                                                      |
| `GITHUB_TOKEN`           | Raises the GitHub API rate limit. It is sent to `github.com` hosts only, never to `raw.githubusercontent.com`, so private repositories need a local checkout. |

Remote builds resolve each branch to a commit once, then fetch files at that commit and cache them in `.cache/docs`. Network errors, 429 and 5xx responses are retried with backoff. A 404 means the file does not exist. Any other failure stops the build. Without a token GitHub allows 60 API requests an hour, and a remote build uses one per library.

`bun run dev` reloads when `site-docs/`, `README.md`, `Cargo.toml`, `nsh.json` or `package.json` changes in a checkout.

```sh
bun run docs:validate
bun run docs:init <library>
bun scripts/docs-cli.ts schema
bun test tests scripts
```

`docs:validate` checks every manifest it can read the way the build does (the local checkouts, or GitHub with `DOCS_SOURCE=remote`, `DOCS_ALLOW_REMOTE=true` or `CI=true`) and that `public/schemas/site-docs.v1.json` matches the schema in `src/lib/site-docs-schema.ts`. `schema` rewrites that file.

## Deploy

```sh
bun run deploy
bun run deploy:preview
bun run deploy:dry
```

`cf` needs Node 22.23, 24.22 or 26.12, or a later release of the same major. CI uses Node 24. Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the environment. The worker `supernsh` serves supernsh.dev (`cloudflare.config.ts`). A deploy attaches supernsh.dev to the Worker. Without a terminal, as in CI, `cf` overrides an existing origin for the domain and conflicting DNS records without asking. Check both before the first deploy, and remove only what you mean to replace.

## CI

`.github/workflows/ci.yml` runs on pull requests and on pushes to `master`, with two jobs side by side. `source` runs typecheck, format, lint, `docs:validate` and tests. `build` runs a remote build, the brand check, the i18n check and `check:links`. A push to `master` then deploys the `dist/` that passed those checks, passed on as the `site-dist` artifact. The deploy job does not build again.

The README casing test skips docs pages built from a library README. Library descriptions from `Cargo.toml`, `nsh.json` or `package.json` are shown with `supernsh` in lowercase.

## Automatic deploys

Set up once:

1. Create the GitHub repository for this folder with `master` as the default branch.
2. Create an environment named `production` and limit it to `master`.
3. Check the DNS records of supernsh.dev and any Worker or Pages project that serves it. The first CI deploy overrides an existing origin and conflicting DNS records without asking.
4. Create a Cloudflare API token. Cloudflare's [GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) uses the Edit Cloudflare Workers template; limit it to your account and the supernsh.dev zone. Cloudflare's docs do not list the permissions a Custom Domain deploy needs, so if the first deploy fails on a permission, add the one the error names.
5. Add the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to the `production` environment.
6. Optional: add the `PUBLIC_*` values from `.env.example` as repository variables. The build job reads them and it is outside the environment, so environment variables do not reach it.

Without the two secrets, the deploy job prints a notice and skips.

The library repositories need no workflows or tokens. Every six hours `rebuild.yml` compares the site commit and the `master` commit of each library with the ones recorded by the last deploy run. It builds and deploys only when something differs, so a failed deploy of a site commit is retried too. To rebuild at once, run the Rebuild workflow by hand, or send a dispatch:

```sh
gh api repos/<owner>/<repo>/dispatches -f event_type=library-docs-changed
```

- Run Rebuild by hand after adding the secrets. A skipped deploy also records the commits.
- The record lives in the Actions cache. If GitHub drops it, the next run rebuilds.
- A failed build deploys nothing and records nothing, so the next run tries again.
- A run whose commit is no longer the head of `master` does not deploy.
- GitHub turns off scheduled workflows in a public repository after 60 days without activity. Turn Rebuild on again in the Actions tab, or run it by hand.

## Environment

Copy `.env.example` to `.env` and fill in what the site uses. Blank values stay off, and analytics stays off outside production unless `PUBLIC_ANALYTICS=true`.

## Social images

Every page gets its own image at `/og/<path>.png`, drawn at build time by `src/lib/og.ts`. The pictures behind the cards are in `src/assets/og`: one per library, plus `site.jpg` for everything else. After changing a shader, build and preview the site, then draw them again:

```sh
(cd scripts/social && bun install)
bun scripts/social/library-og.js http://localhost:4321
```

## Published endpoints

Every page has a Markdown and a plain text copy at its own path with `.md` and `.txt`, listed in `/llms.txt` and joined in `/llms-full.txt`. The blog has an RSS feed at `/feed.xml`.

The site ships `/sitemap-index.xml`, which points to `/sitemap-0.xml` (`/sitemap.xml` redirects to the index), `/robots.txt` and a 404 page. Response headers live in `public/_headers`. Redirects are generated into `dist/_redirects` by `src/lib/redirects.ts`. `bun run build` also writes the Pagefind search index, so search does not work in `bun run dev`.
