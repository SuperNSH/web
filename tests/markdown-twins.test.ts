import { describe, expect, test } from "bun:test";
import { postMarkdown } from "../src/lib/blog-markdown";
import { libraryMarkdown } from "../src/lib/library-markdown";
import { libraryBySlug } from "../src/lib/library-registry";

describe("Markdown copies", () => {
  test("a post keeps its headings, paragraphs and code", () => {
    const markdown = postMarkdown({
      sections: [
        { id: "a", heading: "One", paragraphs: ["First.", "Second."], code: { lang: "bash", code: "nsh add x" } },
      ],
    });
    expect(markdown).toBe("## One\n\nFirst.\n\nSecond.\n\n```bash\nnsh add x\n```");
  });

  test("a library page lists its install commands and docs", () => {
    const lib = libraryBySlug("query");
    if (!lib) throw new Error("query is missing from the registry");
    const markdown = libraryMarkdown(lib, [{ slug: "overview", title: "Overview" }]);
    for (const command of Object.values(lib.install)) expect(markdown).toContain(command);
    expect(markdown).toContain("[Overview](/query/latest/docs/overview/)");
  });
});
