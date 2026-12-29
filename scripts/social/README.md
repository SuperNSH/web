# SuperNSH social artwork

Run these commands from the web project with Bun and Google Chrome installed.

```sh
bun install --cwd scripts/social --frozen-lockfile
bun run social
bun run social --preset all
bun run social --preset 04 --seed 72 --scale 900
```

The default is Dense Contours 04. Each entry in `presets.json` lists shader time, scale, base color and accent color. The seed sets shader time. Lower scales bring the contours closer together. Add a numbered entry to keep a new combination.

Each run writes a 1024 × 1024 avatar, a 1500 × 500 X cover, a 1640 × 720 Facebook cover, a 1200 × 630 background and the resolved settings to `scripts/social/output/<preset>-<seed>-<scale>/`. Use `--out` to choose another output directory. Repeating a run replaces that combination's files.

The renderer and fade settings in `social-art.mjs` and `layout.json` come from the brand repository’s SuperNSH generator.

The approved PNGs and transparent mark live in `src/assets/social/`. Keep the originals for exact reuse across machines because WebGL rendering can vary by GPU. The shader is adapted from the brand-core 0.5.5 contour field and runs independently of the footer. The site’s live OG image stays separate.
