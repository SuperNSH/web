import { describe, expect, test } from "bun:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { callout } from "@hmziqrs/brand-core/markdown/callout";
import { codeMeta } from "@hmziqrs/brand-core/markdown/code-meta";
import { rehypeBuildCodeTabs, rehypeMarkCodeTabs } from "../src/lib/markdown/code-tabs";
import {
  containerDirective,
  hasLanguageToggle,
  langProseRemarkPlugins,
} from "../src/lib/markdown/lang-prose";

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  remarkPlugins: [...langProseRemarkPlugins],
  remarkRehype: {
    handlers: {
      containerDirective: containerDirective as never,
    },
  },
  rehypePlugins: [callout, rehypeMarkCodeTabs, codeMeta, rehypeBuildCodeTabs],
});

const render = async (markdown: string) => (await processor.render(markdown)).code;

describe("language prose directives", () => {
  test("renders tsx and rust containers with data-lang attributes, no-js labels, and nested markdown", async () => {
    const md = [
      ":::tsx",
      "Use `staleTime` in [options](https://example.com).",
      "",
      "- first",
      "  - nested",
      "- second",
      ":::",
      "",
      ":::rust",
      "- third",
      "- fourth",
      ":::",
    ].join("\n");
    const html = await render(md);
    expect(html).toContain('<div data-lang-prose="" data-lang="tsx">');
    expect(html).toContain('<div data-lang-prose="" data-lang="rust">');
    expect(html).toContain(
      '<div data-lang-prose-label="" data-pagefind-ignore="" class="text-xs font-medium text-muted-foreground [[data-preferred-lang]_&#x26;]:hidden">TSX</div>',
    );
    expect(html).toContain(
      '<div data-lang-prose-label="" data-pagefind-ignore="" class="text-xs font-medium text-muted-foreground [[data-preferred-lang]_&#x26;]:hidden">Rust</div>',
    );
    expect(html).toContain("<code>staleTime</code>");
    expect(html).toContain('<a href="https://example.com">options</a>');
    expect(html).toContain("<li>nested</li>");
    expect(html).toContain("<li>third</li>");
  });

  test("renders callouts and fenced code blocks including paired tabs inside language containers", async () => {
    const md = [
      ":::tsx",
      "> [!NOTE]",
      "> Watch the key order.",
      "",
      "```tsx",
      "const a = 1;",
      "```",
      "```rust",
      "let a = 1;",
      "```",
      ":::",
    ].join("\n");
    const html = await render(md);
    expect(html).toContain('<div data-lang-prose="" data-lang="tsx">');
    expect(html).toContain('data-slot="alert"');
    expect(html).toContain('data-lang-tabs=""');
    expect(html).toContain("const a = 1;");
    expect(html).toContain("let a = 1;");
  });

  test("renders directive blocks case-insensitively and preserves code fence examples", async () => {
    const md = [
      ":::TSX",
      "Inside.",
      ":::",
      "",
      "```markdown",
      ":::tsx",
      "literal",
      ":::",
      "```",
    ].join("\n");
    const html = await render(md);
    expect(html.split("data-lang-prose=").length - 1).toBe(1);
    expect(html).toContain(":::tsx\nliteral\n:::");
  });

  test("throws on unclosed tsx or rust container directives", async () => {
    await expect(render(":::tsx\nMissing closer.\n")).rejects.toThrow("Unclosed :::tsx directive");
    await expect(render(":::rust\nMissing closer.")).rejects.toThrow("Unclosed :::rust directive");
    await expect(render("::::tsx\n:::note\n:::\n")).rejects.toThrow("Unclosed :::tsx directive");
  });

  test("allows closed directives inside blockquotes and trailing whitespace on closer", async () => {
    const html = await render("> :::tsx\n> Quoted.\n> :::   \n");
    expect(html).toContain('<div data-lang-prose="" data-lang="tsx">');
    expect(html).toContain("Quoted.");
  });

  test("keeps inline colons as literal text", async () => {
    const html = await render("Connect to http://localhost:3000 and pass :foo.");
    expect(html).toContain("http://localhost:3000");
    expect(html).toContain(":foo");
  });

  test("delegates other container directives to brand handlers", async () => {
    const html = await render(":::note\nShared note.\n:::");
    expect(html).toContain('data-slot="alert"');
    expect(html).toContain("Shared note.");
    expect(html).not.toContain("data-lang-prose");
  });

  test("shows language toggle only for paired tabs or both language prose blocks outside code", async () => {
    expect(hasLanguageToggle(await render(":::tsx\nOnly TSX.\n:::"))).toBe(false);
    expect(hasLanguageToggle(await render(":::rust\nOnly Rust.\n:::"))).toBe(false);
    expect(hasLanguageToggle(await render(":::tsx\nTSX.\n:::\n\n:::rust\nRust.\n:::"))).toBe(true);
    expect(hasLanguageToggle(await render("```tsx\na\n```\n```rust\nb\n```"))).toBe(true);
    expect(
      hasLanguageToggle(
        await render(
          '```html\n<div data-lang-prose="" data-lang="tsx"></div>\n<div data-lang-prose="" data-lang="rust"></div>\n<div data-lang-tabs=""></div>\n```',
        ),
      ),
    ).toBe(false);
  });
});
