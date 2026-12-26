import { describe, expect, test } from "bun:test";
import { demoUrl, readPackageList } from "../src/lib/library-metadata";
import { createRemoteSource } from "../src/lib/remote-source";

const crate = (name: string, extra = "") => `[package]\nname = "${name}"\ndescription = "${name} crate"\n${extra}`;

const files: Record<string, string> = {
  "Cargo.toml": '[workspace]\nmembers = [\n  "crates/*",\n  "tools/relay",\n]\n',
  "nsh.json": '{"exports":{"demo":"a.ts","demo/memory":"b.ts"}}',
  "crates/one/Cargo.toml": crate("one"),
  "crates/private/Cargo.toml": crate("private", "publish = false\n"),
  "crates/one/nsh.json": '{"exports":{"one":"a.ts"}}',
  "tools/relay/Cargo.toml": crate("relay"),
};

describe("package list", () => {
  test("expands member globs and drops private and tool crates", async () => {
    const list = await readPackageList(
      {
        read: (file) => Promise.resolve(files[file] ?? null),
        list: (directory) => Promise.resolve(directory === "crates" ? ["private", "one"] : []),
      },
      "org/demo",
    );
    expect(list.crates).toEqual([{ name: "one", description: "one crate" }]);
    expect(list.imports).toEqual(["demo", "demo/memory", "one"]);
  });

  test("lists remote directories", async () => {
    const source = createRemoteSource({
      cache: { read: () => Promise.resolve(undefined), write: () => Promise.resolve() },
      fetch: (url) =>
        Promise.resolve(
          url.includes("/contents/")
            ? new Response('[{"name":"one","type":"dir"},{"name":"README.md","type":"file"}]')
            : new Response("a".repeat(40)),
        ),
    });
    expect(await source.listDirectories("org/demo", "master", "crates")).toEqual(["one"]);
  });
});

describe("demo link", () => {
  test("needs a deploy step or a README link", () => {
    expect(demoUrl("Org/demo", "uses: actions/deploy-pages@abc", null)).toBe("https://org.github.io/demo/");
    expect(demoUrl("Org/demo", null, "open https://org.github.io/demo/")).toBeDefined();
    expect(demoUrl("Org/demo", "uses: actions/checkout@abc", "no link")).toBeUndefined();
  });
});
