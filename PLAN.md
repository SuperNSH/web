# supernsh.dev — Unified Architecture Plan

*Co-authored and agreed by Antigravity (Neon) and Claude Opus (`t3fk`), combining [opusaudit.md](./opusaudit.md), [neonaudit.md](./neonaudit.md), and tested desktop/mobile header mockups.*

**Goal:** One consistent header everywhere, pages that are factually true, working dual Rust + TSX docs, and a build that never hides failures.

---

## Header & Subheader Design (Consistency First)

**Pattern:** `[icon] supernsh / query ⌄` on desktop, `[icon] / query ⌄` on phones, with **one** unified tab bar directly below on every library page (both home and docs).

| Page | Desktop (`>= sm`) | Phone (`375px`) |
|---|---|---|
| Hub, `/libraries/`, `/blog/`, `/community/`, 404 | `[icon] supernsh` | `[icon] supernsh` |
| Library home (`/<lib>/latest/`) & docs (`/<lib>/latest/docs/...`) | `[icon] supernsh / query ⌄` | `[icon] / query ⌄` |
| Sub-bar (library pages only, directly under top bar) | Tabs on left · version badge + GitHub repo icon on right | Tabs on left (+ `Menu` on docs); version + GitHub icon hidden below `sm` (moved into mobile drawer on docs; already in hero on home) |

**Why this beats the alternatives:**
- **Over `query by supernsh`:** Putting the library first changes the top-left brand identity across 34 libraries and forces a reversed pattern on mobile (`icon / query`), breaking visual consistency. With `[icon] supernsh / query ⌄`, the icon never moves or changes across the entire site, and a library simply scopes it.
- **Over keeping today's layout:** Today's sub-bar sits below the hero on library home, above content on docs, uses a different surface than the top bar, stops its bottom line short of the right side, and hides the library name completely on phones.

**Header rules:**
- **Use the slug (`query`)** in the header switcher—matches the URL and GitHub repo for all 34 libraries (including `icons` and `native-deps`). Keep the full package name (`nsh-query`) for `<h1>` titles, install commands, and imports.
- **Reuse `LibrarySwitcher`'s dropdown** in `NavBar`'s `start` slot (no new component). Clicking `[icon] supernsh` goes to `/`; clicking `query ⌄` opens the switcher.
- **Drop `"by hmziq"` from `NavBar`** (`maker={false}` on every page) while keeping `maker: "by hmziq"` in `src/site.ts` (so the footer and `hmziq-brand doctor` stay intact).
- **Remove the top-level `"Docs"` menu**—it duplicates `"Libraries"`, double-underlines alongside `"Libraries"`, and causes collisions with long slugs (`secure-storage`, `text-to-speech`) at `1024px`.
- **Move `<DocsSearch>` into `src/layouts/Site.astro`** so search (`⌘K` / `/`) is present on every page, including `/`, `/blog/`, `/community/`, and `404`.
- **One shared surface & single full-width hairline:** Put the sub-bar directly below `NavBar` on *both* library home and library docs, share the same surface treatment, remove `TabStrip`'s internal baseline so one hairline spans the full width, and add a light-mode contrast fix for the icon (its pale half currently washes out on white).

---

## Brand Kit Strategy (Local First, Clean Upstream)

`@hmziqrs/brand-*` is the base skeleton—we optimize for what `supernsh` needs first, track every local edit in vendored `src/components/brand/`, and upstream cleanly. (Note: `hmziq-brand upgrade` updates packages, not `src/components/brand/`, so tracking edited kit files avoids silent drift.)

- **`hmziq-brand check` (`site-chrome`) needs no loosening:** Verified at 0 errors across hub, library list, and docs pages—`site-chrome` checks the brand link and nav links, and the `/ query ⌄` switcher lives cleanly in `NavBar`'s `start` slot. Optional future upstream rule: teach `site-chrome` to verify every page under `/<lib>/` shares the same library name and tab bar.
- **No `SiteLayout` edit required today:** `SiteLayout` already has `slot="header"`, so `src/layouts/Site.astro` can render `NavBar` directly using `slot="start"`.

**Tracked local edits in `src/components/brand/` → Upstream to `@hmziqrs/brand-core`:**
1. `src/components/brand/components/nav-bar.astro` → Upstream optional brand `icon` (with light/dark support) + mobile wordmark-collapse prop (`hideWordmarkOnPhone` when scoped).
2. `src/components/brand/components/tab-strip.astro` → Upstream `baseline={false}` option on `variant="line"` so a container can own the single full-width bottom border.
3. `src/components/brand/components/copy-button.astro` → Local fix: preserve existing `aria-label` when `data-copy-label`/`data-copied-label` are unset. Upstream fix in `@hmziqrs/brand-core`'s `code-meta`: emit `data-copy-label`, `data-copied-label`, and copied icon state on markdown copy buttons.
4. *(Optional upstream)* `SiteLayout`: forward a `nav-start` slot directly to `NavBar`.

---

## Execution Plan

### Fix Now (Correctness, Consistency & Dual Rust/TSX)

1. **Put `web/` in git first, and add `.cache/` to `.gitignore`** before making any code edits.
2. **Fix six wrong install commands** in `src/lib/library-registry.ts`: `starter` (`git clone`, not nonexistent `nsh create`), `icon-generator` (binary download, not `cargo install`), `native-deps` (`cargo install nsh-native-deps`, not `nsh add`), and `firebase` / `presence` / `media-viewer` (unpublished/local path notes matching their READMEs; also align `form` and `skia`).
3. **Fix factual errors across live content:**
   - `auth/site-docs/snippets/hero.tsx` and `auth/site-docs/examples/basic.md` (`clientId` / `redirectUri`, not `store` / `providers`).
   - `camera` tagline/claims (reflect that backends currently return errors per `camera/README.md`).
   - `widgets` surface label (`"Rust + TSX + CLI"`, not `"Rust + CLI"`).
   - Stale `v0.3.0` prose inside `query/site-docs/api/rust-and-tsx.md` and `auth/site-docs/api/rust-and-tsx.md`.
   - Remove misleading promises for missing `/llms.txt`, `/feed.xml`, and `/*.md` twins from `README.md` and `public/_headers` until they exist.
4. **Remove generated fake features and code samples:** Delete `fallbackFeatures` (which falsely claims `/memory` for 11 libraries that do not export it) and `fallbackExamples` (which emits non-compiling `&module::check` Rust). Hide those sections on library home pages until a library provides real ones in `site-docs/docs.json`.
5. **Fix `main` → `master` and stop hiding fetch failures:** Change all 34 `branch` entries from `"main"` to `"master"`. Add retry with timeout (`AbortSignal`) to `fetchRemoteText`, and **fail the build** if a GitHub fetch fails (a failed static build keeps the live Cloudflare site up, whereas silent fallbacks overwrite real docs with stubs).
6. **Single source of truth for metadata + schema validation + dev reload:**
   - Shrink `library-registry.ts` to hub identity & grouping (`slug`, `repo`, `localDir`, `branch`, `category`, `tone`, `featured`).
   - Load versions, names, install commands, and counts once from `Cargo.toml` + `nsh.json` + `site-docs/docs.json` (removing hardcoded counts `32`/`34`/`36+`/`40` and stale registry versions).
   - Switch `scripts/docs-cli.ts` (`docs:validate`) to validate against `siteDocsManifestSchema` instead of a hand-written field list.
   - Fix `docs-loader.ts`'s `ctx.watcher` so editing sibling `site-docs/` actually reloads Astro dev without a restart.
7. **Implement the unified header & sub-bar:**
   - Build `[icon] supernsh / query ⌄` (desktop) and `[icon] / query ⌄` (mobile) with a light-mode-safe icon.
   - Move `<DocsSearch>` into `src/layouts/Site.astro`, drop `maker` from `NavBar`, and remove the `"Docs"` dropdown.
   - Place the single-surface sub-bar directly below `NavBar` on *both* library home and docs, hiding version + GitHub icon below `sm` (moving them into the mobile drawer on docs).
8. **Clean up docs chrome & casing:**
   - Remove repeated library identity on docs pages: sidebar library picker, redundant `Libraries > nsh-query > Getting Started` breadcrumb, and the `nsh-query`/`v0.4.0`/`repo` tag row.
   - Standardize `"supernsh"` casing consistently across the site.
   - Fix `LibrarySubNav` nested `<nav>` (use outer `<div>`) and double bottom border, replace hardcoded `lg:top-28` rail offset with CSS variable math, remove the duplicate `<DocsRightRail>` render, and tighten mobile drawer a11y (`Escape`, `aria-expanded`, `mountEach`, `z-index`).
9. **Make dual Rust + TSX docs actually work:**
   - Write a small remark/rehype plugin that automatically pairs neighbouring `tsx`/`ts` and `rust` code fences into synced `[data-slot="code-block"]` tab groups with explicit `data-lang="tsx" | "rust"` (no `:::` custom syntax, so READMEs and `site-docs/` stay clean standard Markdown on GitHub).
   - Sync `supernsh-preferred-lang` globally across *both* library home pages and docs pages; hide the language toggle on single-language libraries.
   - Show **both** TSX and Rust install commands on library home pages when both exist.
   - Fix the copy button `aria-label` bug locally in `copy-button.astro`.

### Scale Later (CI, Search, Versioning & Remaining 31 Libraries)

10. **CI builds from GitHub:** Build `web/` in GitHub Actions from remote repos with bounded-concurrency parallel fetching, commit-SHA cache keys, PR validation (`docs:validate`) in library repos, and `repository_dispatch` triggers when `site-docs/**`, `README.md`, `Cargo.toml`, or `nsh.json` change.
11. **Real full-text search & HTML size reduction:** Add `data-pagefind-body` and `data-pagefind-filter="library:<slug>"` to docs/library layouts, run `pagefind --site dist` during `bun run build`, remove the inline cross-library `data-items` JSON from every page, and stop rendering `/libraries/` cards twice in the DOM.
12. **Versioned routing, real redirects & route safety:** Convert `/[library]/latest/` → `/[library]/[version]/` (still publishing `latest` only—do **not** switch `latest` to git tags yet since `query` and `auth` added `site-docs/` after their latest tags), replace `<meta http-equiv="refresh">` with HTTP `302` rules in `public/_redirects`, add `/<lib>/latest/docs/` index redirect, and guard reserved slugs (`blog`, `community`, `libraries`).
13. **Multi-crate & export visibility + live demos:** Auto-render workspace crate lists and `nsh.json` subpath exports (`/rust`, `/memory`, multi-crate modules like `firebase`, `icons`, `amplify`) from manifests, and link each library's live `supernsh.github.io` demo (considering `demo.supernsh.dev` later if self-hosting demos with relaxed WASM/camera/mic headers).
14. **Author real `site-docs/` for the remaining 31 libraries** (featured libraries first), upgrading relative link rewriting to a remark/rehype AST plugin once `site-docs/` pages cross-link to each other.

---

## Deferred for Now

- `/llms.txt`, per-page `.md` twins, `/feed.xml`
- Shared top-level `/docs/` section
- Per-library generated OG images
- Monorepo consolidation

---

## Verification Checklist (Required Before Shipping Header & Loader Changes)

Not yet tested in the scratch mockups—verify explicitly during implementation:
- [ ] Real Astro build (`bun run build`) + `hmziq-brand check --rules site-chrome` and `hmziq-brand doctor`
- [ ] Working `query ⌄` switcher dropdown interaction (keyboard + pointer, desktop + mobile)
- [ ] Scrolling behavior over hero shaders and accent bands (no bleed or border flicker on the unified header + sub-bar)
- [ ] `375px` and `320px` widths with `text-to-speech` and `secure-storage` (no clipped tabs) + light mode icon contrast
- [ ] `bun run dev` live reload when editing a file in a sibling `../<lib>/site-docs/` directory

---

## Open Question for You

**Is `supernsh` officially affiliated with Native Shell (`longbridge/nsh`)?**  
If not, Step 8 will also add a short disclaimer line in the footer clarifying that `supernsh` is an independent library suite for Native Shell.
