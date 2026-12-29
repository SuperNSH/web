import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { color, readTheme, svgPaint } from "@hmziqrs/brand-core/color";
import { ogCardFor, renderOgPng, type OgCtx, type OgEntryLike } from "@hmziqrs/brand-core/og";
import logo from "#src/assets/supernsh.svg?raw";
import site from "#src/site";

const require = createRequire(join(process.cwd(), "package.json"));
const BACKGROUNDS = join(process.cwd(), "src/assets/og");
const FADE = [
  { at: 0, opacity: 0.94 },
  { at: 0.5, opacity: 0.68 },
  { at: 1, opacity: 0.05 },
];

const ctx: OgCtx = {
  Resvg,
  fontFiles: ["onest-latin-400-normal.ttf", "onest-latin-500-normal.ttf", "onest-latin-600-normal.ttf"].map((name) =>
    require.resolve(`@hmziqrs/brand-core/assets/fonts/${name}`),
  ),
  color,
  svgPaint,
};

const themeDark = readTheme(
  [
    require.resolve("@hmziqrs/brand-core/palette.css"),
    require.resolve("@hmziqrs/brand-core/system.css"),
    join(process.cwd(), "src/styles/palettes.css"),
  ]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n"),
).dark;

const signed = { ...site, og: { ...site.og, logo, logoSize: 72 } };

function backgroundFor(path: string | undefined) {
  const [first = ""] = (path ?? "").split("/").filter(Boolean);
  const file = [first, "site"].map((name) => join(BACKGROUNDS, `${name}.jpg`)).find((name) => existsSync(name));
  return file ? { data: readFileSync(file), mime: "image/jpeg", fade: FADE } : undefined;
}

export function ogPng(entry: OgEntryLike | null): Promise<Buffer> {
  const card = ogCardFor({ ...entry, background: backgroundFor(entry?.path) }, signed);
  return sharp(renderOgPng(ctx, themeDark, signed, card))
    .png({ palette: true, quality: 90 })
    .toBuffer();
}
