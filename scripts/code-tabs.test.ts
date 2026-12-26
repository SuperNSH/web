import { describe, expect, test } from "bun:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { codeMeta } from "@hmziqrs/brand-core/markdown/code-meta";
import { rehypeBuildCodeTabs, rehypeMarkCodeTabs } from "../src/lib/markdown/code-tabs";

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  rehypePlugins: [rehypeMarkCodeTabs, codeMeta, rehypeBuildCodeTabs],
});

const fence = (lang: string, body = lang, meta = "") => `\`\`\`${lang} ${meta}\n${body}\n\`\`\`\n`;
const render = async (markdown: string) => (await processor.render(markdown)).code;
const count = (html: string, needle: string) => html.split(needle).length - 1;
const groups = (html: string) => count(html, "data-lang-tabs");

describe("code tabs", () => {
  test("pairs neighbouring tsx and rust fences in either order, TSX first", async () => {
    for (const source of [fence("tsx") + "\n" + fence("rust"), fence("rust") + fence("ts")]) {
      const html = await render(source);
      expect(groups(html)).toBe(1);
      expect(count(html, 'role="tab"')).toBe(2);
      expect(count(html, 'role="tabpanel"')).toBe(2);
      expect(html.indexOf(">TSX</button>")).toBeLessThan(html.indexOf(">Rust</button>"));
      expect(count(html, 'data-slot="code-block"')).toBe(1);
    }
  });

  test("gives each panel its own copy text", async () => {
    const html = await render(fence("tsx", "const a = 1;") + fence("rust", "let b = 2;"));
    expect(html).toContain('data-copy-text="const a = 1;"');
    expect(html).toContain('data-copy-text="let b = 2;"');
  });

  test("uses unique ids for every group", async () => {
    const pair = fence("tsx") + fence("rust");
    const html = await render(`${pair}\ntext\n\n${pair}`);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(groups(html)).toBe(2);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("keeps a fence title", async () => {
    const html = await render(fence("tsx", "a", 'title="src/a.tsx"') + fence("rust"));
    expect(html).toContain("src/a.tsx");
  });

  test("works inside lists", async () => {
    const indented = (fence("tsx") + fence("rust")).replace(/^/gm, "  ");
    expect(groups(await render(`- item\n\n${indented}`))).toBe(1);
  });

  test("leaves everything else alone", async () => {
    for (const source of [
      fence("tsx"),
      fence("tsx") + fence("ts"),
      fence("rust") + fence("rust"),
      fence("bash") + fence("rust"),
      fence("toml") + fence("tsx"),
      fence("json") + fence("rust"),
      fence("tsx") + "\nThen in Rust:\n\n" + fence("rust"),
      fence("tsx") + "\n<!-- split -->\n\n" + fence("rust"),
      fence("tsx") + "\n## Rust\n\n" + fence("rust"),
    ]) {
      expect(groups(await render(source))).toBe(0);
    }
  });
});
