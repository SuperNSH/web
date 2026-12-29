import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import path from "node:path";

const dist = path.resolve(import.meta.dirname, "../dist");

const hidden = /<(script|style|code|pre|template)\b[\s\S]*?<\/\1>/gi;
const commands = /<[^>]*data-slot="copy-row"[\s\S]*?<\/button>/gi;
const spoken = /\s(?:alt|title|aria-label|content|placeholder)="([^"]*)"/g;
const inlineCode = /`[^`\s]+`/g;
const addresses = /(?:https?:\/\/|github:|github\.com\/)[^\s"'<>]*/g;
const readmeFallback = /<div\b[^>]*\sdata-docs-source="readme"/;

function miscased(html: string): string | undefined {
  if (readmeFallback.test(html)) return undefined;
  return visibleText(html)
    .match(/.{0,40}SuperNSH.{0,40}/)?.[0]
    .trim();
}

function visibleText(html: string): string {
  const page = html.replace(hidden, " ").replace(commands, " ");
  const attributes = [...page.matchAll(spoken)].map((match) => match[1]);
  return [page.replace(/<[^>]*>/g, " "), ...attributes].join(" ").replace(inlineCode, " ").replace(addresses, " ");
}

const pages = await Array.fromAsync(new Bun.Glob("**/*.html").scan({ cwd: dist })).catch(() => []);

describe("brand casing", () => {
  test("finds built pages, so run bun run build first", () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  test("writes supernsh in lowercase in visible page text", async () => {
    const wrong: string[] = [];
    for (const page of pages) {
      const found = miscased(await readFile(path.join(dist, page), "utf-8"));
      if (found) wrong.push(`${page}: ${found}`);
    }
    expect(wrong).toEqual([]);
  });

  test("skips only a docs page built from a library README", () => {
    const page = (source: string) => `<div class="x" data-docs-source="${source}"><p>SuperNSH</p></div>`;
    expect(miscased(page("readme"))).toBeUndefined();
    expect(miscased(page("site-docs"))).toBe("SuperNSH");
    expect(miscased('<p>SuperNSH &#x3C;div data-docs-source="readme"></p>')).toBeDefined();
  });
});
