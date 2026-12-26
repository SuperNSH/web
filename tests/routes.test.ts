import { describe, expect, test } from "bun:test";
import { assertNoSlugCollisions, reservedSlugs } from "../src/lib/reserved-routes";

describe("reserved library slugs", () => {
  test("come from the pages and public folders", () => {
    const reserved = reservedSlugs();
    for (const name of ["blog", "community", "libraries", "404", "schemas", "pagefind"]) {
      expect(reserved.has(name)).toBe(true);
    }
    expect(reserved.has("query")).toBe(false);
  });

  test("a colliding slug fails", () => {
    expect(() => assertNoSlugCollisions(["query", "blog"])).toThrow("blog");
  });
});
