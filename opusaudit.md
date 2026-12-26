# Architecture audit: the supernsh docs site

Audited 2026-12-26 by Claude Opus 5.6, with four Sonnet sub-agents. Scope: this repo (`web/`), its build in `dist/`, and the 34 library repos beside it. Line numbers are from that date. Paths without a prefix are inside `web/`; paths such as `auth/README.md` are in the library's own repo.

## Verdict

The structure is right. Keep one domain with a path per library (`/query/latest/docs/...`), modelled on tanstack.com. Do not move to a subdomain per library.

The weak parts are what fills that structure:

1. Some pages say things about libraries that are not true.
2. The build depends on one laptop, and a CI build would hide its own failures.
3. The Rust/TSX split is shown in the interface but does nothing on docs pages.

None of these needs a redesign.

## Strengths

- **One domain suits this project.** The 34 libraries share a maintainer, a design system and a stack. One site gives them a single search, library switcher and sitemap. The saved TSX/Rust preference uses `localStorage`, which would not carry across subdomains.
- **Docs live with the code.** Each library can hold a `site-docs/` folder with a `docs.json` manifest, so docs change in the same pull request as the API. Code samples are real files, not strings inside JSON.
- **A new library gets a page straight away.** One entry in `src/lib/library-registry.ts` creates its home page and a docs page built from its README.
- **Local editing is simple.** The loader reads sibling folders first, as TanStack's site does.
- **Broken manifests stop the build.** An invalid `docs.json`, or a listed file that is missing, throws an error.
- **The static output is healthy.** The build has 120 pages and 302 files. All 4,501 internal links resolve. Cloudflare's limit is 20,000 files on the free plan, so there is plenty of room.
- **Standalone products stay separate.** supermotion.fyi and scode.fyi have their own sites, which is right for products that are not libraries.

## Weaknesses

### 1. Pages that are wrong today

This matters most, because readers will copy these commands and samples.

**Generated claims.** Only `query`, `auth` and `starter` have `site-docs`. The other 31 library home pages use generated text and code:

- All 31 tell readers to import `<library>/memory` in tests (`src/lib/docs-loader.ts:108`). Eleven of them do not export it: amplify, firebase, form, http, icon-generator, icons, native-deps, presence, skia, webgpu and widgets.
- The generated Rust sample refers to `module::check` (`src/lib/docs-loader.ts:143`). Most of the libraries have no public `check` function, so the sample very likely does not compile for them.

**Install commands.** These come from `src/lib/library-registry.ts`:

| Library | Site says | Library README says |
|---|---|---|
| starter (line 626) | `nsh create my-app --template starter` | `git clone`; `nsh` 0.11.0 has no `create` command |
| icon-generator (line 641) | `cargo install nsh-icon-generator` | Download a binary; it is a TypeScript CLI, not a crate |
| native-deps (line 656) | `nsh add native-deps` | `cargo install nsh-native-deps` |
| firebase (line 319) | `nsh add nsh-firebase` | This version is not published; clone it and use a path |
| presence (line 241) | `nsh add nsh-presence` | Use a local path |
| media-viewer (line 476) | `nsh add nsh-media-viewer` | Use a local path |

The `form` and `skia` READMEs also use `nsh add github:SuperNSH/...` where the site uses a bare package name.

**Other errors**

- **auth sample:** `auth/site-docs/snippets/hero.tsx` passes `store` and `providers` to `createAuth`. The real config takes `clientId` and `redirectUri` (`auth/tsx/types.ts:35`). `auth/site-docs/examples/basic.md` has the same mistake.
- **camera:** the site promises native capture (`src/lib/library-registry.ts:349`). The README says every backend is unwired and returns an error (`camera/README.md:95`).
- **widgets:** listed as "Rust + CLI" (`src/lib/library-registry.ts:176`), but it has a TSX package.
- **Versions:** they are stored in the registry and also read from `Cargo.toml`. For 27 of 34 libraries, `/libraries/` shows a different version from the library's own page. `starter` shows 0.4.0 but is tagged v1.1.0. `icon-generator` shows 0.2.0 but is tagged v0.5.0.
- **Library count:** the site says 32 (`src/lib/landing.ts:129`), 34 (`src/lib/hyper.ts:270`) and 40 (`src/lib/blog.ts:21`).

**Fix:** correct the commands and samples. Remove the generated features and code, and hide those sections until a library has real ones. Keep only identity and grouping in the registry (slug, repo, branch, category, colour), and read everything else from the library's repo. Calculate the library count.

### 2. The build pipeline

- **Wrong branch.** All 34 registry entries say `main` (first at `src/lib/library-registry.ts:139`), but every library repo uses `master`. This puts wrong GitHub links on all 44 docs pages.
- **Failed downloads are hidden.** When a GitHub fetch fails, the loader returns nothing (`src/lib/docs-loader.ts:56`) and publishes a stub page. Combined with the wrong branch, a CI build would probably replace every library's docs with stubs and still pass.
- **Builds depend on a laptop.** `web/` is not in git and has no CI. A build uses whatever is checked out beside it. During the audit, the local `query` and `auth` checkouts were each 2 commits behind GitHub.
- **Downloaded docs never refresh.** The cache is keyed by branch name with no expiry (`src/lib/docs-loader.ts:45`). A CI job that keeps this folder between runs would serve old docs. `.cache/` is also missing from `.gitignore`.
- **Validation is weaker than the build.** `docs:validate` checks a hand-written list of fields (`scripts/docs-cli.ts:21`), not the schema the build uses. A manifest can pass validation and then fail the build.
- **Docs edits probably need a dev server restart.** The loader watches sibling folders but does nothing when they change (`src/lib/docs-loader.ts:307`).

**Fix:** put `web/` in a repo and build it in CI from GitHub. Correct the branch, make any failed fetch fail the build, and have each library trigger a rebuild when its docs change. Use the build's schema in `docs:validate`.

### 3. Rust and TSX

- **The language toggle has no effect on docs pages.** It appears on all 44, but it looks for code tabs and none of those pages has any. Library home pages have the tabs but not the toggle.
- **The `lang` field does very little.** It only adds a small "Rust" or "TSX" badge.
- **Only one install command is shown.** Library home pages pick the TSX command when both exist (`src/pages/[library]/latest/index.astro:69`), although Rust users install differently.

**Fix:** see "Rust and TSX docs" below.

### 4. Growth

- **There is only one version.** `latest` is a fixed folder name, and the loader cannot read git tags.
- **Search will get heavy.** The full index is embedded in 79 of 120 pages. It is about 15 KB now, or 3 KB compressed. With 10 docs pages per library it would be about 120 KB, or 22 KB compressed.
- **Search is shallow.** It covers titles and summaries, not page text. The search box supports Pagefind, but the index is turned off (`astro.config.ts:13`).
- **Library names can clash with site pages.** Nothing stops a library from being called `blog`, `community` or `libraries`.
- **Some URLs are rough.** `/query/` is a "Redirecting" page, not a real redirect. `/query/latest/docs/` does not exist.
- **The README promises missing files.** `README.md:34` lists `/feed.xml`, `/llms.txt` and markdown copies of pages. The build has none of them.

### 5. Branding and demos

- **The header never names the library.** It says "supernsh by hmziq" everywhere. On phones the bar below hides the library name too, so it disappears once you scroll.
- **The link to Native Shell is unclear.** Native Shell (NSH) is developed at `longbridge/nsh`, and its crates also start with `nsh-`. No statement was found saying whether supernsh is official.
- **Demos are hard to find.** 27 library READMEs link to demos on `supernsh.github.io`. The library home pages do not.

## Recommended decisions

### Subdomains

Do not use one per library. It would mean 34 hosts to configure and keep consistent, and cross-library search would have to be rebuilt.

The one subdomain worth considering is `demo.supernsh.dev`. The main site's security headers would block WebAssembly, camera and microphone, and loosening them for demos would weaken the docs site. The current GitHub Pages demos can stay where they are; they only need links.

### Rust and TSX docs

Keep one page per topic, with no `/rust/` or `/tsx/` in the URL. Most libraries share the same concepts in both languages, and two trees would duplicate them.

- Show paired samples as tabs that follow the saved preference. Tauri's plugin docs work this way.
- Write separate pages only where the APIs really differ, such as `auth` sign-in flows and `widgets` authoring.
- Show both install commands.
- Hide the toggle for libraries with one language.

### Header

Use **supernsh Query**, following "TanStack Query". Link "supernsh" to the home page and "Query" to the library's home.

- "Query by supernsh" is weaker because the nav bar hides the "by" text on phones, which leaves no brand.
- "Query by NSH" would suggest an official Native Shell library.
- On phones, shorten "supernsh" to its square mark. In a mockup at 375 px, even "Query" was cut off beside the full wordmark. The shortened form has not been mocked up.
- Remove the duplicate name from the bar below. Keep `nsh-query` in headings and install commands, since that is what people type.
- If supernsh is not affiliated with Native Shell, say so in the footer.

### Versions

Change the route to `/[library]/[version]/` now, but publish only `latest`. Add an older version when a library has a breaking release worth keeping docs for.

Do not switch `latest` to release tags yet. In `query` and `auth`, `site-docs` was added after the newest tag, so their docs would disappear.

## Suggested order

1. Correct the install commands, the `auth` samples and the camera description. Remove the generated claims and code.
2. Change `main` to `master`, and make failed fetches fail the build.
3. Remove duplicated versions and counts.
4. Put `web/` in git, with CI and rebuild triggers.
5. Make the language tabs work, and show both install commands.
6. Change the header and add demo links.
7. Add the version to the route, turn on Pagefind, and fix the redirects and reserved names.
8. Write real `site-docs` for the other 31 libraries, starting with the featured ones.

## How this was checked

**Checked directly:** source files, the existing build, local git state, all internal links, the `nsh` command list, and header mockups at desktop and phone widths.

**Read by sub-agents only:** how TanStack and Tauri run their docs, Cloudflare's file limit, and the comparison of Rust and TSX APIs, which covered query, auth, firebase, widgets and camera in depth.

**Not checked:**

- No CI or GitHub-sourced build was run. The stub-page risk comes from reading the code.
- No code samples were compiled.
- Whether each package is published on crates.io was not looked up.
- The live site and the demo links were not visited.
- The dev server was not run.
