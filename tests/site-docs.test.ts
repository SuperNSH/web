import { describe, expect, test } from "bun:test";
import published from "../public/schemas/site-docs.v1.json";
import { parseCargoFacts } from "../src/lib/library-metadata";
import { checkManifest, siteDocsJsonSchema, siteDocsManifestSchema } from "../src/lib/site-docs-schema";

describe("site docs schema", () => {
  test("published JSON schema matches the zod schema", () => {
    expect(published as unknown).toEqual(JSON.parse(JSON.stringify(siteDocsJsonSchema())));
  });

  test("rejects a wrong slug, repeated page slugs and paths outside site-docs", () => {
    const page = { slug: "overview", file: "../README.md", title: "Overview" };
    const manifest = siteDocsManifestSchema.parse({
      slug: "other",
      name: "nsh-query",
      shortName: "Query",
      tagline: "A long enough tagline.",
      install: {},
      groups: [{ label: "Start", tab: "get-started", items: [page, page] }],
    });
    expect(checkManifest(manifest, "query")).toHaveLength(4);
  });
});

describe("Cargo.toml facts", () => {
  test("reads a version inherited from the workspace", () => {
    const toml = '[package]\nname = "a"\nversion.workspace = true\n\n[workspace.package]\nversion = "1.2.3"\n';
    expect(parseCargoFacts(toml)).toEqual({ name: "a", version: "1.2.3", description: undefined });
  });

  test("reads a workspace root without a package table", () => {
    expect(parseCargoFacts('[workspace.package]\nversion = "0.3.0"\n').version).toBe("0.3.0");
  });

  test("ignores versions of dependencies", () => {
    const toml = '[package]\nname = "a"\nversion = "2.0.0"\n[dependencies.b]\nversion = "9.9.9"\n';
    expect(parseCargoFacts(toml).version).toBe("2.0.0");
  });
});
