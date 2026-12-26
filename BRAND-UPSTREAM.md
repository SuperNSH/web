# Local brand kit changes to send upstream

## src/components/brand/components/nav-bar.astro

Changed:
- New optional `icon` prop (image URL). Renders a 28px image before the wordmark inside the home link, in all three variants.
- New optional `hideWordmarkOnPhone` prop. Under 40rem of header width the wordmark is visually hidden and stays the link's accessible name. The `absolute!` class is needed because the wordmark's own styles set its position, which otherwise leaves a gap after the icon.

Why: supernsh shows its mark in the header, and library pages need the room for the library name on phones.

Send upstream: both props in `NavBarProps` in brand-core, with the same behaviour in the Astro and Svelte nav bars.

## src/components/brand/components/tab-strip.astro

Changed:
- New optional `baseline` prop, default `true`. `baseline={false}` removes the bottom line of the list.

Why: the library tab bar draws one full-width hairline, so the strip's own line doubled it.

Send upstream: `baseline` in `TabStripProps` in brand-core.

## Not changed here, worth raising upstream

- Under 360px the header needs tighter action spacing. The app does this through `rowClass` with a child selector in `src/layouts/Site.astro`, which depends on the markup of `nav-bar-actions.astro`.
- A hero with `data-under-nav` only pulls up by `--nav-h`. The app extends this in `src/styles/app.css` for its second bar.
