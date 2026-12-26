import { describe, expect, test } from "bun:test";
import { rewriteRepoRelativeLinks } from "../src/lib/readme-links";

const lib = { repo: "SuperNSH/query", branch: "master" };
const blob = "https://github.com/SuperNSH/query/blob/master";
const rewrite = (markdown: string) => rewriteRepoRelativeLinks(markdown, lib);

describe("README fallback links", () => {
  test("a relative image becomes a text link, never an image", () => {
    expect(rewrite('![Shot](./docs/shot.png "Title")')).toBe(`[Shot](${blob}/docs/shot.png)`);
    expect(rewrite("![](docs/shot.png)")).toBe(`[shot.png](${blob}/docs/shot.png)`);
  });

  test("a linked relative image keeps the outer link", () => {
    expect(rewrite("[![Demo](demo.gif)](https://example.com)")).toBe("[Demo](https://example.com)");
    expect(rewrite("[![Demo](demo.gif)](docs/a.md)")).toBe(`[Demo](${blob}/docs/a.md)`);
  });

  test("a relative HTML image is dropped", () => {
    expect(rewrite('a <img src="logo.svg" width="80"> b')).toBe("a  b");
  });

  test("remote images stay and relative links point at the repository", () => {
    const remote = "![CI](https://example.com/badge.svg) <img src='https://example.com/a.png'>";
    expect(rewrite(remote)).toBe(remote);
    expect(rewrite("[Guide](./docs/guide.md) [Sibling](../auth/README.md)")).toBe(
      `[Guide](${blob}/docs/guide.md) [Sibling](https://github.com/SuperNSH/auth)`,
    );
  });
});
