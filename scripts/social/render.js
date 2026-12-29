import { chromium } from "playwright";
import sharp from "sharp";
import { parseArgs } from "node:util";
import { join } from "node:path";
import { renderSocialArt } from "./social-art.mjs";
import layout from "./layout.json";
import presets from "./presets.json";

const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    preset: { type: "string", default: presets.default },
    seed: { type: "string" },
    scale: { type: "string" },
    out: { type: "string", default: join(import.meta.dir, "output") },
  },
});
const ids = values.preset === "all" ? Object.keys(presets.variants) : [values.preset];
const logo = Buffer.from(
  await Bun.file(join(import.meta.dir, "../../src/assets/social/mark.svg")).arrayBuffer(),
).toString("base64");
const font = Buffer.from(
  await Bun.file(
    join(import.meta.dir, "../../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2"),
  ).arrayBuffer(),
).toString("base64");
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ path: join(import.meta.dir, "contour.js") });
  for (const id of ids) {
    if (!Object.hasOwn(presets.variants, id)) throw new Error("Unknown preset " + id);
    const [seed, size, a, b] = presets.variants[id];
    const time = Number(values.seed ?? seed),
      scale = Number(values.scale ?? size);
    if (!Number.isFinite(time) || !Number.isFinite(scale) || scale <= 0)
      throw new Error("Use a numeric seed and positive scale");
    const config = { time, scale, base: presets.colors[a], hot: presets.colors[b] };
    const folder = join(values.out, id + "-" + time + "-" + scale);
    await Bun.write(join(folder, "settings.json"), JSON.stringify(config, null, 2) + "\n");
    /** @type {(width: number) => Promise<import("sharp").Sharp>} */
    const paint = async (width) => {
      const data = await page.evaluate(
        (args) =>
          /** @type {Window & { paint: (options: { width: number, time: number, scale: number, base: number[], hot: number[] }) => string }} */ (
            /** @type {unknown} */ (window)
          ).paint(args),
        { ...config, width },
      );
      return sharp(Buffer.from(data.split(",")[1], "base64"));
    };
    const images = await page.evaluate(renderSocialArt, { name: "supernsh", font, logo, texture: config, layout });
    for (const [file, url] of Object.entries(images)) {
      await Bun.write(join(folder, file), Buffer.from(url.split(",")[1], "base64"));
    }
    await (
      await paint(1200)
    )
      .extract({ left: 0, top: 197, width: 1200, height: 630 })
      .png()
      .toFile(join(folder, "og-background.png"));
    console.log(folder);
  }
} finally {
  await browser.close();
}
