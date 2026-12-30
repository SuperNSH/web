# Local brand kit changes to send upstream

These changes live in `patches/@hmziqrs%2Fbrand-astro@0.7.0.patch`, which `bun install` applies to the published kit. Paths are inside the package's `src/`. When a kit release includes a change, drop it from the patch and from this file.

To change the patch, run `bun patch @hmziqrs/brand-astro`, edit the files in `node_modules`, then run `bun patch --commit 'node_modules/@hmziqrs/brand-astro'`.

## components/nav-bar.astro

Changed:

- New optional `icon` prop (image URL). Renders a 28px image before the wordmark inside the home link, in all three variants.
- New optional `hideWordmarkOnPhone` prop. Under 40rem of header width the wordmark is visually hidden and stays the link's accessible name. The `absolute!` class is needed because the wordmark's own styles set its position, which otherwise leaves a gap after the icon.

Why: supernsh shows its mark in the header, and library pages need the room for the library name on phones.

Send upstream: both props in `NavBarProps` in brand-core, with the same behaviour in the Astro and Svelte nav bars.

## components/tab-strip.astro

Changed:

- New optional `baseline` prop, default `true`. `baseline={false}` removes the bottom line of the list.

Why: the library tab bar draws one full-width hairline, so the strip's own line doubled it.

Send upstream: `baseline` in `TabStripProps` in brand-core.

## blocks/content/docs-search.astro

Changed:

- `items` is optional, and `data-items` is left out when there are none, so a Pagefind-only dialog ships no list in the page.
- New optional `scope` prop: `{ filter, value, label, restLabel }`. Matches with that Pagefind filter are listed first under `label`, the rest under `restLabel`.
- New optional `labels.failed`, shown when the index cannot load. Before, a failed load with no items said nothing matched.
- The list shows the loading text during the first search.
- Pagefind starts loading when the dialog opens. A failed import is not kept, and result data is fetched in parallel.

Why: supernsh replaced the inline list of every docs page with the Pagefind index, and library pages should rank their own library first.

Send upstream: `scope` and `labels.failed` in `DocsSearchProps` in brand-core, same behaviour in Svelte.

## blocks/content/post-article.astro

Changed:

- `data-pagefind-ignore` on the block holding the share bar, byline, back link and pager.

Why: they are inside the indexed article and their text showed up in search excerpts.

Send upstream: the same attribute in the Astro and Svelte post articles.

## components/copy-button.astro

Changed:

- The labelled button also carries `data-copied-label`, and the script falls back to any such label on the page.
- The original `aria-label` is kept in the script and restored after the copied state. Before, a button without `data-copy-label` lost its name.
- A visually hidden `role="status"` element announces the copy.

Why: copying was silent for screen readers and could leave a button with an empty name.

Send upstream: the same behaviour in the Astro and Svelte copy buttons.

## components/code-block.astro

Changed:

- Under `sm` the copy button sits on its own row above the code when there is no label bar.

Why: the button column beside the code took a large share of a phone's width.

Send upstream: the same layout in the Astro and Svelte code blocks.

## components/tab-strip.astro (short labels)

Changed:

- Route items take an optional `shortLabel`, shown under `sm`. `label` stays the accessible name.

Why: five library tabs did not fit on a phone.

Send upstream: `shortLabel` in `TabStripItem` in brand-core, for all drivers and both frameworks.

## components/rail.astro

Changed:

- A `route` rail renders `data-rail-driver="static"`, so `bindRail` does not call `scrollIntoView`. The server markup is unchanged. `src/components/supernsh-docs-shell.astro` scrolls the sidebar itself.

Why: brand-core `dist/rail.js:187` calls `scrollIntoView` on the current sidebar item. That moves the browser's Tab start point, so the first Tab on a desktop docs page skipped "Skip to content" and the header.

Send upstream: in `bindRail`, set the scroll container's `scrollTop` only when the current item is out of view. Then this change can go.

## blocks/content/docs-search.astro (status line)

Changed:

- The footer status is visually hidden while the list is empty.

Why: "Nothing matches" showed twice. The status stays the live region.

Send upstream: the same in the Astro and Svelte search dialogs.

## blocks/sections/commitment-cards.astro

Changed:

- The card number is `text-foreground/85`, up from `/75`.

Why: on the accent card the number was 4.19:1 in light mode.

Send upstream: the same in both frameworks.

## Not changed here, worth raising upstream

- `--orange-ink` equals `--orange`, which is 2.61:1 on the light background. It needs a darker light-mode value. The app uses the `yellow` tone for tool libraries instead.

- Under 360px the header needs tighter action spacing. The app does this through `rowClass` with a child selector in `src/layouts/Site.astro`, which depends on the markup of `nav-bar-actions.astro`.
- A hero with `data-under-nav` only pulls up by `--nav-h`. The app extends this in `src/styles/app.css` for its second bar.

## palette.css in brand-core (kept in `src/styles/palettes.css`, not in the patch)

Changed:

- Light `--background` is `oklch(0.9999 0 0)` instead of `oklch(1 0 0)`. Both display as `#ffffff`.

Why: Chrome without a GPU draws the light contour footer red and yellow, because the `color-mix` in `footer-veil.css` goes just above white and wraps. `hmziq-brand review` uses that renderer, and so can crawlers and link previews.

Send upstream: the same value in `palette.css`, then drop the override here.
