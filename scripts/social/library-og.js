import { chromium } from "playwright";
import sharp from "sharp";
import { join } from "node:path";

const SIZE = { width: 1200, height: 630 };
const SETTLE_MS = 1200;
const origin = Bun.argv[2] ?? "http://localhost:4321";
const root = join(import.meta.dir, "../..");
const out = join(root, "src/assets/og");
const jpeg = { quality: 80, mozjpeg: true };

const home = await (await fetch(`${origin}/libraries/`)).text();
const targets = [
  ["site", "/"],
  ...[...new Set([...home.matchAll(/href="\/([a-z0-9-]+)\/latest\/"/g)].map((match) => match[1]))].map((slug) => [
    slug,
    `/${slug}/latest/`,
  ]),
];

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: SIZE, colorScheme: "dark" });
  for (const [name, path] of targets) {
    await page.goto(`${origin}${path}`, { waitUntil: "load" });
    await page.addStyleTag({
      content:
        "body *{visibility:hidden!important}[data-slot=hero-shell] canvas{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important}",
    });
    await page.waitForTimeout(SETTLE_MS);
    const shot = await page.screenshot({ type: "png" });
    await sharp(shot)
      .jpeg(jpeg)
      .toFile(join(out, `${name}.jpg`));
    console.log(name);
  }
} finally {
  await browser.close();
}
