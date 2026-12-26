# SuperNSH Web Architecture Audit

**Scope:** `/Users/hmziq/nsh/web` (`supernsh.dev`) and all 36 sibling repositories under `/Users/hmziq/nsh/`  
**Date:** 2026-12-26  
**Stack:** Astro 7 (`output: "static"`), Cloudflare Workers Assets, `@hmziqrs/brand-core` / `@hmziqrs/brand-check`, Paraglide i18n (`en`)

---

## Executive Verdict

| Question | Verdict | Rationale |
|---|---|---|
| **Subpaths (`supernsh.dev/<lib>/...`) vs. Subdomains (`<lib>.supernsh.dev`)** | **Keep subpaths** for all 34 NSH libraries; **separate domains** only for standalone products (`supermotion.fyi`, `scode.fyi`). | 34 libraries—many of them focused OS bridges like `wake-lock`, `share`, and `device-info`—would create massive DNS/deploy/search fragmentation on subdomains. Subpaths pool SEO authority, keep `localStorage` preferences (`supernsh-preferred-lang`, sidebar state, theme) unified, and run on one Cloudflare Worker. |
| **TanStack-inspired multi-repo hub on Astro static** | **Right foundation, unfinished plumbing.** | Co-locating `site-docs/` inside each repo with an explicit manifest and `README.md` fallback is the exact right pattern for a 34-repo ecosystem. However, the current implementation has active breakage (`main` vs `master`, dead TSX/Rust switcher, broken Pagefind wiring) and scaling bottlenecks that must be fixed before authoring the remaining 31 `site-docs/` manifests. |
| **Header branding: `supernsh` vs. `query by supernsh`** | **Keep `supernsh` (`by hmziq`) in the top header.** | Swapping the header wordmark/maker per library fails `@hmziqrs/brand-check` (`site-chrome` and `doctor-site`), conflicts with the portfolio-wide `by hmziq` maker grammar, and worsens already redundant library chrome. Surface library identity once via `LibrarySubNav`/sidebar or a compact `supernsh / nsh-query` switcher. |
| **Dual Rust + TSX documentation** | **Needs first-class support.** | The `TSX \| Rust` switcher is currently a no-op on every docs page and unmounted on library home pages, and the site does not yet read `nsh.json` subpath exports or multi-crate workspaces (`firebase`, `icons`, `amplify`). |

---

## 1. Strengths of the Current Architecture

1. **Docs co-located with code (`site-docs/` inside each library repo)**
   - API changes and documentation updates live in the same PR.
   - Contributors get direct "Edit this page on GitHub" links tied to the source repo.
   - Only 3 of 34 repos (`query`, `auth`, `starter`) have `site-docs/` today, and the remaining 31 automatically fall back to `README.md` (`src/lib/docs-loader.ts:273-298`), allowing all 34 libraries to exist on the site immediately while migrating incrementally.

2. **Explicit `site-docs/docs.json` allowlist prevents ingesting internal noise**
   - Inspecting all 36 sibling repos confirms their `docs/` folders are overwhelmingly internal engineering artifacts (`brief.md`, `decisions.md`, `goals.md`, `parity.md`) plus thousands of proof/screenshot files under `docs/evidence/**` (`starter`: 2,736 files; `webgpu`: 363; `firebase`: 135; `widgets`: 113; `http`: 112; `auth`: 101).
   - Never auto-scrape `docs/**`. Keeping `site-docs/docs.json` as an explicit curated contract (with selective adoption of genuine user guides like `webgpu/docs/guide/`) is 100% validated.

3. **Schema-driven contract + scaffolding CLI**
   - `src/lib/site-docs-schema.ts`, `public/schemas/site-docs.v1.json`, and `scripts/docs-cli.ts` (`bun run docs:init <slug>`, `bun run docs:validate`) enforce structure and ban inline code snippets in favor of real external snippet files (`site-docs/snippets/*`).

4. **Static Astro on Cloudflare Workers Assets**
   - Unlike `tanstack.com` (which uses SSR + edge caching because external contributors push doc edits constantly across independently staffed repos), static pre-rendering gives `supernsh.dev` zero runtime latency, zero GitHub API outage risk at request time, and near-zero hosting cost—provided CI triggers and multi-repo caching are wired properly.

5. **Clean domain boundary already emerging in the workspace**
   - All 34 NSH libraries share one mental model, one `nsh add` CLI workflow, and one design system under `supernsh.dev`.
   - Meanwhile, standalone flagship products in `/Users/hmziq/nsh/`—`motion` (`SuperNSH/supermotion` → `supermotion.fyi`, 5-crate video/motion engine) and `scode` (`superNSH/scode` → `scode.fyi`, desktop IDE)—already have separate domains and are excluded from `bump-nsh.ts`. Linking out to them from `supernsh.dev` rather than forcing them into the standard plugin template keeps the hub cohesive.

6. **Future-proof URL structure & working Shiki highlighting**
   - `/<library>/latest/` and `/<library>/latest/docs/<slug>/` establish clear URL hierarchy.
   - Despite `syntaxHighlight: false` in `brand-copy.ts:38`, `@hmziqrs/brand-core/markdown/code-meta` highlights 184/184 markdown code blocks in `dist/` with Shiki's JS regex engine (`brandCode` theme).

---

## 2. Weaknesses, Bugs & Scaling Risks

### P0 — Broken Right Now

#### 1. Every library entry points at the wrong Git branch (`main` vs. `master`)
- **Evidence:** All 36 sibling repositories in `/Users/hmziq/nsh/` use `master` as `HEAD` and `origin/HEAD` (and `/Users/hmziq/nsh/bump-nsh.ts` defaults to `master`). `src/lib/library-registry.ts` hardcodes `branch: "main"` on all 34 entries.
- **Impact:** Local dev hides this because `docs-loader.ts` reads sibling folders from disk (`../<localDir>`). In CI (`DOCS_SOURCE=remote`), **every remote fetch 404s**. In production today, **every "Edit this page on GitHub" link** (`src/lib/docs-loader.ts:265,289`) and **every rewritten README link** (`src/lib/docs-loader.ts:182`) **404s**.
- **Fix:** Switch default branch metadata to `master` (or detect/configure per repo and verify in CI).

#### 2. The `TSX | Rust` switcher is a complete no-op on every docs page
- **Evidence:**
  - `src/components/library-switcher.astro:69-122` persists `supernsh-preferred-lang` in `localStorage` and runs `syncCodeBlocks(lang)`, which queries `[data-slot="code-block"] [role="tab"]` and clicks the first tab whose lowercased `textContent` contains `"tsx"` or `"rust"`.
  - Verified in `dist/`: across all 44 docs pages, `codeMeta` renders **184 markdown code blocks with 0 `[role="tab"]` elements** and no `data-lang` attribute. Clicking `TSX` or `Rust` in the docs sidebar does literally nothing.
  - On the 34 library landing pages (`src/pages/[library]/latest/index.astro:186-196`)—the *only* place `<CodeBlock files={examples} />` renders tabbed TSX/Rust panels—`LibrarySwitcher` is **not mounted**, so the saved preference is never restored there either.
  - `text.includes(lang)` (`src/components/library-switcher.astro:96`) is also fragile (a filename containing `trust` matches `"rust"`, and `"TypeScript"` won't match `"tsx"`).
  - `item.lang` (`"rust" | "tsx" | "both"` in `site-docs/docs.json`) only synthesizes a sidebar/header badge (`src/lib/docs-loader.ts:251-252`); it does not filter navigation or respond to the language switcher.
- **Fix:**
  1. Add a markdown code-group plugin (e.g., `:::code-group` or adjacent fenced-block pairing) that emits synced `[data-slot="code-block"]` tab groups with explicit `data-lang="tsx" | "rust"`.
  2. Mount a tiny global language-sync listener in `Site.astro` (or shared client module) so `supernsh-preferred-lang` applies identically on library home pages *and* docs pages.
  3. Match on explicit `data-lang` attributes instead of `textContent.includes(...)`.

#### 3. Pagefind search is silently broken and missing `data-pagefind-body`
- **Evidence:**
  - `astro.config.ts:13` passes `search: false` (along with `css: "all"` and `check: "error"`), all of which `brand-copy.ts:18-23` **silently ignores**.
  - `package.json:47` includes `"pagefind": "^1.6.0"`, but `"build": "astro build"` (`package.json:14`) never runs Pagefind; `dist/pagefind/` does not exist (0 files).
  - At runtime (`src/components/brand/blocks/content/docs-search.astro:259-299`), `DocsSearch` tries to `import("/pagefind/pagefind.js")`, hits a 404, catches it silently, and permanently falls back to substring matching on `item.title + " " + item.lede` only (no body text, headings, or code search).
  - Even if Pagefind were run today, `SuperNshDocsShell` does not use `DocsLayout` or `ReadingShell`, so **0 of 44 docs pages and 0 of 34 library home pages have `data-pagefind-body`** (only the 3 blog posts have it), and none emit `data-pagefind-filter="library:<slug>"`.
- **Fix:** Add `data-pagefind-body` and `data-pagefind-filter="library:<slug>"` + `data-pagefind-meta` attributes in `SuperNshDocsShell` (and library homes), run `pagefind --site dist` in `bun run build`, and add library-scoped + global search filtering.

#### 4. Markdown code-block copy buttons wipe their `aria-label` on click
- **Evidence:** `@hmziqrs/brand-core/dist/markdown/code-meta.js:40-62` emits `<button data-slot="copy-button" aria-label="Copy code" data-copy-text="...">` without `data-copy-label`, `data-copied-label`, or a check icon SVG. `src/components/brand/blocks/site/prose.astro:35` skips blocks that already have `[data-slot="copy-button"]`, while `src/components/brand/components/copy-button.astro:73-78` overwrites `aria-label` with `button.dataset.copiedLabel ?? ""` and then `button.dataset.copyLabel ?? ""`.
- **Impact:** Clicking copy on any of the 184 markdown code blocks permanently clears `aria-label=""` and shows no visual "copied" check feedback.
- **Fix:** Supply `data-copy-label`, `data-copied-label`, and copied icon state (either upstream in `brand-core` `code-meta` or via a tiny rehype post-pass in `brand-copy.ts`).

#### 5. Relative link rewriting mutates fenced code blocks
- **Evidence:** `rewriteRepoRelativeLinks` (`src/lib/docs-loader.ts:172-185`) runs a regex across raw markdown text before parsing, without skipping fenced code blocks. It also rewrites images `![](...)` to `github.com/.../blob/...` (an HTML page, not raw bytes—though 0 READMEs currently embed relative images), and does not run on `site-docs/*.md` files to map cross-doc links (e.g. `./persistence.md` → `/query/latest/docs/guides/persistence/`).
- **Fix:** Replace the raw-string regex with a remark/rehype AST plugin that only visits `link` and `image` nodes, rewrites repo links to `blob/master/...`, maps relative `site-docs/` markdown links to site routes, and maps repo images to `raw.githubusercontent.com/...`.

---

### P1 — Scaling Bombs (Will Hurt at 34 Full Libraries)

#### 6. Full search catalog inlined as JSON into every HTML page
- **Evidence:** `DocsSearch` serializes `JSON.stringify(items)` into `data-items` (`src/components/brand/blocks/content/docs-search.astro:83`) on 79 of 120 HTML pages (`libraries/index.astro`, 34 library homes, 44 docs pages).
- **Current cost:** 15.2 KB per page = **1.17 MB duplicated** across `dist/` today (with only 44 doc entries).
- **Projected cost at 34 full libraries (~500–700 doc pages):** ~150–250 KB of duplicated JSON inside *every* HTML page (~100–175 MB of redundant HTML in `dist/`), harming TTFB, HTML parse time, and Cloudflare static asset upload limits.
- **Fix:** Once Pagefind is enabled, drop the inline cross-library `data-items` payload (pass empty `items={[]}` or a tiny curated quick-jump list of libraries).

#### 7. Multi-repo build pipeline is sequential, un-invalidated, and fragile
- **Evidence:**
  - `libraryDocsLoader` (`src/lib/docs-loader.ts:300-318`) loops sequentially across 34 repos and fetches each file sequentially (`raw.githubusercontent.com`). At 34 repos × ~15 files, a cold CI build makes ~500 sequential HTTP calls with no timeout (`AbortSignal`).
  - Remote cache keys use `${repo}@${ref}` where `ref` is a moving branch (`src/lib/docs-loader.ts:45`), so `.cache/docs` never invalidates when the branch advances.
  - `src/pages/[library]/latest/index.astro:40-43` re-reads `docs.json`, `Cargo.toml`, and snippet files outside the content loader, and `ctx.store.clear()` (`src/lib/docs-loader.ts:304`) discards Astro's incremental build cache every run.
  - **Single point of failure:** Any invalid `docs.json` or missing markdown/snippet file in 1 of 34 repos throws (`src/lib/docs-loader.ts:95,160,248`) and breaks deploys for all 34 libraries.
  - **No CI orchestration:** `web` has no `.github/workflows/` pipeline, and sibling repos don't notify `web` when `site-docs/`, `README.md`, or `Cargo.toml` changes.
- **Fix:**
  1. Resolve each repo's `master` commit SHA via the GitHub API (or fetch repo tarballs / sparse checkouts in parallel with bounded concurrency) and key `.cache/docs` by commit SHA.
  2. Add a reusable GitHub Action in library repos that runs `docs:validate` on PRs touching `site-docs/**` and fires `repository_dispatch` to `SuperNSH/web` on pushes to `master` touching `site-docs/**`, `README.md`, `Cargo.toml`, or `nsh.json`.
  3. Support a resilient fallback mode in production builds (log + warn + keep last-known-good or README fallback if a single repo manifest breaks, while failing hard in PR checks).

#### 8. Duplicated metadata & widespread version/count drift
- **Evidence:** Metadata is scattered across `src/lib/library-registry.ts`, each repo's `site-docs/docs.json`, `src/lib/hyper.ts`, `src/lib/landing.ts`, `src/lib/community.ts`, `src/lib/blog.ts`, and `src/site.ts`.
  - **Version drift:** 29 of 34 versions in `library-registry.ts` are already outdated compared to real `Cargo.toml` / `nsh.json` / git tags (e.g., `query` `0.3.0` → `0.4.0`, `auth` `0.3.0` → `0.4.0`, `widgets` `0.6.0` → `0.7.0`, `starter` `0.4.0` → `1.1.0`, `firebase` `0.3.0` → `0.2.0`). `src/pages/libraries/index.astro:76` renders the stale hardcoded `lib.version`, while `/[library]/latest/` renders the live `Cargo.toml` version—so two pages on the same site disagree.
  - **Stale versions inside prose:** `../query/site-docs/api/rust-and-tsx.md` and `../auth/site-docs/api/rust-and-tsx.md` hardcode `v0.3.0`.
  - **Conflicting library counts across pages:** `32` (`src/lib/landing.ts:126`), `34` (`src/lib/library-registry.ts`, `src/lib/hyper.ts:270`, `src/site.ts:43`), `36+` (`src/lib/community.ts:14`), and `40` (`src/lib/blog.ts:21`, slug `one-domain-for-forty-libraries`).
  - **Type/schema drift:** `LibrarySiteDocsManifest` in `src/lib/library-registry.ts:25-51` defines `version`, omits `lang` on doc items, and expects inline `code` on examples, directly contradicting `src/lib/site-docs-schema.ts` and `public/schemas/site-docs.v1.json` (`"additionalProperties": false`).
- **Fix:** Shrink `library-registry.ts` to pure hub curation (`slug`, `repo`, `localDir`, `branch`, `category`, `tone`, `featured`), introduce a single `libraries` Astro collection loaded *once* from `Cargo.toml` + `nsh.json` + `site-docs/docs.json`, and derive every card, version tag, search lede, and count (`libraries.length`) from it. Delete duplicate interfaces in `library-registry.ts`.

#### 9. Architecture doesn't yet model how SuperNSH libraries actually ship
Inspecting all 36 sibling repos revealed structural realities `web` currently ignores:
- **Zero repos publish to npm.** TSX modules are distributed through **`nsh.json` `exports`** (standard pattern across ~27 repos: `"nsh-<name>"`, `"nsh-<name>/rust"`, `"nsh-<name>/memory"`), while Rust crates publish to **crates.io** via `scripts/publish-crates.sh`, and `icon-generator` distributes prebuilt binaries via GitHub Releases.
- **Multi-crate workspaces are flattened into single-crate cards:**
  - `firebase`: **20 crates** (`crates/nsh-firebase-*`, `0.2.0`, 7 currently unpublished) + **21 TSX subpath exports**.
  - `icons`: root crate + **35 icon-set workspace crates** (`0.5.0`) + Bun CLI.
  - `amplify`: **5 crates** (`0.3.0`) + **6 TSX subpath exports** (note: `amplify/nsh.json` currently has stale `version: "0.1.0"`).
  - `widgets`: dual **Rust + TSX + CLI** (`crates/nsh-widgets-cli` + `tsx/{index,base,kit}.ts`, `0.7.0`), currently mislabeled `"Rust + CLI"` in `src/lib/library-registry.ts:163`.
  - `starter`: no root `Cargo.toml` (only native extensions in `ext/`); version `1.1.0` lives in `nsh.json`.
- **Zero rustdoc coverage across most repos:** 25 of 36 repos have literally `0` `///` or `//!` comments (zero-comment codebase style). Do not build an API docs pipeline that depends on extracting rustdoc prose.
- **Fix:**
  - Parse both `Cargo.toml` (including `[workspace]` members) and `nsh.json` (`version`, `exports`) in the loader.
  - Surface **Exports & Crates** tables automatically on library home / API pages (showing crates.io packages, `nsh.json` subpaths like `/rust` and `/memory`, and accurate install commands per distribution type: `nsh add`, `cargo add`, `cargo install`, GitHub Release binary, or `git clone`).
  - Keep API docs curated in `site-docs/api/*.md` rather than scraping rustdoc.

#### 10. Advertised `/llms.txt`, `.md` twins, and `/feed.xml` do not exist + `data-markdown` bloat
- **Evidence:** `README.md:34` and `public/_headers:47-76` configure `/feed.xml`, `/feed.atom`, `/llms.txt`, `/llms-full.txt`, and `/*.md` markdown twins. Verified in `dist/`: **0 `.md` files**, no `feed.xml`, no `llms.txt`.
- Meanwhile, the "Copy page" button (`src/components/supernsh-docs-shell.astro:90-99`) embeds the entire raw markdown inside a `data-markdown` HTML attribute on every doc page (avg 7.2 KB, up to **16.0 KB** in `dist/firebase/latest/docs/overview/index.html`, totaling **318.4 KB** across 44 pages).
- **Fix:** Generate per-page `.md` twins (using `@hmziqrs/brand-core`'s `twins.js`), `/llms.txt`, `/<library>/latest/llms.txt`, and `/feed.xml`. Have "Copy page" fetch `${location.pathname}index.md` (or `.md` twin) on demand instead of duplicating raw markdown in every HTML document.

---

### P2 — Header Branding, Navigation Hierarchy & URL Design

#### 11. Header branding analysis: Why `query by supernsh` is the wrong move
- **Brand-check enforcement:**
  - `node_modules/@hmziqrs/brand-check` (`site-chrome` rule, enabled as an error in `profile: "hmziq"`) diffs every built HTML page against `/` for header `wordmark + maker`, desktop nav links, CTA label/href, and footer columns. Changing `wordmark` to `query` or `maker` to `by supernsh` on library pages fails `hmziq-brand check`.
  - `doctor-site` verifies `site.maker === "by hmziq"` against the `hmziqSites` roster (`symbol: "Sn"`, `material: "brushed-alloy"`).
- **Brand grammar:** Across the `hmziq` family, `by <maker>` designates the studio/author (`by hmziq`), not a parent library hub.
- **Two clean header patterns that actually work:**
  1. **Option A — Global `supernsh` header + single contextual bar (Recommended, TanStack style):**
     - Top `NavBar` stays identical on every route (`supernsh` `by hmziq` + global nav + `<DocsSearch>` moved into `Site.astro` so search works on `/`, `/blog/`, and `/community/` too).
     - Library identity lives cleanly in the single contextual layer below it—with all duplicates removed (see #12).
     - Zero conflicts with `hmziq-brand check` (`site-chrome`).
  2. **Option B — Inline slash switcher in `NavBar`'s `start` slot (Vercel/GitHub style):**
     - Keep `supernsh` (`by hmziq`) intact and render `/ nsh-query ▾` right beside it via `NavBar`'s `start` slot (`site-chrome` does not compare `start` or `end` slots).
     - Requires forwarding `nav-start` through `Site.astro` and `site-layout.astro`, and careful responsive hiding between `640px` and `1152px` where `NavBar` is already tight.

#### 12. Visual redundancy & layout friction in library chrome
- **Measured on `dist/query/latest/docs/overview/index.html`:**
  - `nsh-query` appears **4 times** in visible chrome (`LibrarySubNav`, sidebar `LibrarySwitcher`, `DocsTitle` breadcrumb, `DocsTitle` `<Tag>`).
  - `v0.4.0` appears **3 times** (`LibrarySubNav`, `LibrarySwitcher`, `DocsTitle` metadata strip).
  - Two sticky bars (`NavBar` 56px + `LibrarySubNav` ~48px) consume **~104px** of vertical space permanently, while side rails hardcode `lg:top-28` (`112px`, `src/components/supernsh-docs-shell.astro:42,131,138`) instead of deriving from CSS custom properties.
  - `LibrarySubNav` wraps `<TabStrip driver="route">` inside `<nav>` (`src/components/library-sub-nav.astro:24,46`), producing **nested `<nav>` landmarks** and a **double bottom border** (`border-y` on wrapper + `border-b` on `tabStrip.line`).
  - `DocsSearch` is absent on `/`, `/blog/`, `/community/`, and `/404/`.
- **Fix:**
  - Deduplicate so library name + version appear **once** on docs pages (keep them in the sidebar `LibrarySwitcher`, drop the redundant `nsh-query`/`v0.4.0`/`repo` tag row from `DocsTitle`, and strip the repeated name/version from `LibrarySubNav` on docs—or drop `LibrarySubNav` on docs and place top tabs cleanly inside the sidebar/header).
  - Change `LibrarySubNav`'s outer wrapper from `<nav>` to `<div>` and remove the duplicate border.
  - Move `<DocsSearch>` to `Site.astro` so `⌘K` / `/` works site-wide.

#### 13. Half-wired `/latest/` versioning & meta-refresh redirects
- **Evidence:** `latest` is a literal folder (`src/pages/[library]/latest/...`) instead of `[version]`, `DocsSidebar` discards its `versions` prop (`versions: _versions` in `src/components/brand/blocks/content/docs-sidebar.astro:17`), and `/[library]/` redirects via `<meta http-equiv="refresh">` (`src/pages/[library]/index.astro:22`) instead of an HTTP redirect.
- **Decision to make deliberately while libraries are `0.x`:**
  - **Keep `/latest/`** if you intend to publish side-by-side `v1`/`v2` doc branches later (replace meta-refresh with Cloudflare `302` rules in `public/_redirects`, and convert the directory to `[version]` once multi-ref loading is needed).
  - **Or simplify to `/<library>/docs/<slug>/`** now for shorter, cleaner URLs, and only mount legacy majors at `/<library>/v1/...` when a breaking major actually ships (the Astro/Nuxt/Cloudflare model).
- **Also consider a top-level `/docs/` section** for shared Native Shell concepts (CLI install, Rust + TSX bridge, 6-target build setup, `/memory` testing pattern) so you don't repeat them across 34 libraries.

---

### P3 — Technical Debt & Baseline Cleanups

- **Incomplete markdown pipeline in `brand-copy.ts:38-41`:** Missing `remarkDirective`, `directiveSource`, `brandDirectiveHandlers`, `fenceMetaRemark`, `fenceMetaRehype`, `figure`, and `braceEscape` compared to `node_modules/@hmziqrs/brand-core/dist/markdown/processor.js:68-107`. Result: `:::note`/`:::tip`/`:::steps` callouts and ```` ```tsx title="foo.tsx" {2-4} ```` fence metadata don't work. Also note `brandLangGrammars` lacks `swift`, `kotlin`, `objc`, `gradle`, `groovy`, `cmake` if platform setup guides need native snippets.
- **Duplicate DOM rendering:**
  - `src/components/supernsh-docs-shell.astro:131-137` mounts `<DocsRightRail toc={[]} />` **twice** for responsive breakpoints.
  - `src/pages/libraries/index.astro:58-137` renders all 34 `<OutlineCard>` elements **twice** (once under `panel-all`, once under `panel-<category>`), inflating `dist/libraries/index.html` to 186.1 KB.
- **Hardcoded `"overview"` slug assumptions:** `library-switcher.astro:55`, `docs-helpers.ts:43`, and `libraries/index.astro:88,125` hardcode `"overview"`; any library manifest whose first page isn't slugged `overview` will 404.
- **Synthetic fallback code risk:** `fallbackExamples` (`src/lib/docs-loader.ts:114-142`) generates Rust code calling `&module::check`, which may not exist in the crate.
- **Naive frontmatter parser:** `parseFrontmatter` (`src/lib/docs-loader.ts:15-26`) parses line-by-line on `:`; replace with a standard YAML parser if frontmatter grows beyond flat `title`/`summary` strings.
- **Mobile drawer UX/a11y (`src/components/supernsh-docs-shell.astro:170-184`):** Listeners bound outside `mountEach`, no `Escape` key handler, no `aria-expanded` state, no scroll lock, and `z-40` backdrop ties with `NavBar` (`z-40`).
- **Unlocalized internal links:** `/libraries/` and `/community/` links in `supernsh-docs-shell.astro:72`, `library-switcher.astro:27`, and `docs-right-rail.astro:22` bypass `siteGo(locals)`.
- **Pre-existing `hmziq-brand check` baseline issues:** `shared-og` across 84 pages sharing `/og.png` (consider generated per-library OG cards), `colors` errors in `src/styles/palettes.css`, `section-lede-prop` errors in vendored `src/components/brand/blocks/`, and `literal-text` i18n warnings.
- **Legacy boilerplate leftovers:** `src/pages/robots.txt.ts:8` disallows nonexistent `/api/` and `/kit/`; `src/assets/covers/example.svg` is unused; `README.md:30` claims Arabic/Chinese pages while `project.inlang/settings.json` is `en`-only.

---

## 3. Target Architecture Blueprint

### Domain & URL Topology

```text
supernsh.dev/                          → Ecosystem landing page (counts/featured derived from loader)
supernsh.dev/docs/...                  → Shared Native Shell guide (CLI, Rust+TSX bridge, 6 targets, /memory)
supernsh.dev/libraries/                → Filterable directory (single card list, client-filtered, live versions)
supernsh.dev/<lib>/                    → HTTP 302 redirect (via public/_redirects) → /<lib>/latest/
supernsh.dev/<lib>/latest/             → Library home (Hero, Install, Synced TSX/Rust examples, Crates & Exports)
supernsh.dev/<lib>/latest/docs/<slug>/ → Library docs (Synced TSX/Rust code groups, Pagefind-indexed)
supernsh.dev/<lib>/latest/llms.txt     → Per-library LLM index
supernsh.dev/<lib>/latest/docs/<slug>/index.md → Markdown twin (also backs "Copy page")
supernsh.dev/llms.txt                  → Ecosystem LLM index

Standalone products (linked out from supernsh.dev, own repos & domains):
supermotion.fyi                        → SuperMotion video/motion engine
scode.fyi                              → SuperCode desktop IDE
```

### Unified Data Pipeline

```text
34 Library Repos (branch: master)
  ├── Cargo.toml         → workspace/crate version + member crate list
  ├── nsh.json           → TSX exports (/rust, /memory, subpaths) + app/template version
  ├── site-docs/docs.json + *.md + snippets/*  (primary curated docs)
  └── README.md          (fallback when site-docs/ absent)
           │
           ▼  (Local sibling read in dev │ Parallel SHA-cached fetch/tarball in CI)
  Astro Content Layer (loaded ONCE)
  ├── libraries collection     → merged metadata, live version, crates, TSX exports, install commands
  └── libraryDocs collection   → rendered HTML (directives + fence meta + synced TSX/Rust code groups + AST link rewriter)
           │
           ▼  (bun run build && pagefind --site dist)
  Cloudflare Workers Assets (dist/)
  ├── Static HTML pages (with data-pagefind-body + data-pagefind-filter="library:<slug>")
  ├── /pagefind/* full-text search index (no inline cross-library data-items bloat)
  ├── /*.md twins + /llms.txt + /<lib>/latest/llms.txt
  └── _redirects (HTTP 302 for /<lib>/ → /<lib>/latest/)
```

### Polyrepo CI Sync (or Monorepo Note)

- **Staying polyrepo:** Add a shared reusable workflow (`SuperNSH/.github`) called by all 34 repos:
  1. **On PRs:** validate `site-docs/docs.json`, referenced markdown files, and snippet paths against `site-docs.v1.json`.
  2. **On push to `master`** (paths: `site-docs/**`, `README.md`, `Cargo.toml`, `nsh.json`): send `repository_dispatch` (`docs-updated`) to `SuperNSH/web`, which rebuilds and deploys via Cloudflare Workers with SHA-keyed caching.
- **Note on repo topology:** If maintaining 34 separate repositories ever feels heavy for a small team, consolidating the small NSH modules into a single workspace monorepo removes remote fetching, branch skew, and `repository_dispatch` entirely while keeping the exact same `site-docs/` contract and subpath URL structure.

---

## 4. Prioritized Action Plan

### Phase 1 — Fix Active Breakage (Do First)
- [ ] Change `branch: "main"` → `"master"` in `src/lib/library-registry.ts` (and verify every repo slug/remote).
- [ ] Consolidate metadata into a single `libraries` + `libraryDocs` loader reading `Cargo.toml` + `nsh.json` + `site-docs/docs.json`; remove duplicated versions/counts from `library-registry.ts`, `landing.ts`, `hyper.ts`, `community.ts`, and `blog.ts`.
- [ ] Fix `rewriteRepoRelativeLinks` to run as an AST plugin (skipping fenced code blocks, pointing to `master`, mapping `site-docs/` cross-links).
- [ ] Fix markdown code-block copy buttons so `aria-label` is preserved and copied-state feedback works.

### Phase 2 — Make Dual Rust + TSX & Search Actually Work
- [ ] Enable `remarkDirective`, `fenceMetaRemark`, `fenceMetaRehype`, and a tabbed `TSX | Rust` code-group plugin in `brand-copy.ts`.
- [ ] Wire a global `supernsh-preferred-lang` sync script on *both* library home pages and docs pages using explicit `data-lang` attributes.
- [ ] Render workspace crate lists and `nsh.json` subpath exports (`/rust`, `/memory`, multi-crate modules like `firebase`/`icons`/`amplify`) from real manifests; fix `widgets` surface to `"Rust + TSX + CLI"`.
- [ ] Add `data-pagefind-body` and `data-pagefind-filter="library:<slug>"` to library/docs layouts, run `pagefind --site dist` in `bun run build`, move `<DocsSearch>` into `Site.astro`, and stop inlining the cross-library `data-items` JSON into HTML.

### Phase 3 — Clean Up Header, Chrome & URLs
- [ ] Keep global `NavBar` as `supernsh` (`by hmziq`) and eliminate the 3–4× repetition of library name/version across `LibrarySubNav`, `LibrarySwitcher`, and `DocsTitle`.
- [ ] Fix `LibrarySubNav` nested `<nav>` + double border, deduplicate `DocsRightRail` and `/libraries/` DOM cards, and fix mobile drawer a11y (`Escape`, `aria-expanded`, `mountEach`, `z-index`).
- [ ] Replace `<meta http-equiv="refresh">` in `src/pages/[library]/index.astro` with HTTP redirects in `public/_redirects` (or simplify URLs by dropping `/latest/` until multi-version docs exist).
- [ ] Add a shared top-level `/docs/` section for ecosystem-wide Native Shell guides.

### Phase 4 — Scale to All 34 Libraries & Production CI
- [ ] Switch remote loader to parallel SHA-keyed fetching (or sparse checkout/tarballs) with timeouts and per-library fault isolation.
- [ ] Generate `.md` twins, `/llms.txt`, `/<lib>/latest/llms.txt`, and `/feed.xml`; switch "Copy page" to fetch the `.md` twin instead of inlining `data-markdown`.
- [ ] Add GitHub Actions PR validation (`docs:validate`) + `repository_dispatch` rebuild triggers across the 34 library repositories.
- [ ] Resolve baseline `hmziq-brand check` errors (`shared-og` via generated per-library OG cards, `palettes.css`, etc.).
