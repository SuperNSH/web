import { expect, test } from "bun:test";
import { pageMarkdown, stripSampleMarkers } from "#src/lib/page-markdown";

test("sample markers are removed and code fences stay next to each other", () => {
  const source =
    "Intro\n\n<!-- sample-pair: a.tsx | a.rs -->\n```tsx\na\n```\n```rust\nb\n```\n<!-- sample: c.rs -->\n```rust\nc\n```\n<!-- anti-pattern -->\n```tsx\nbad\n```\n";
  expect(stripSampleMarkers(source)).toBe(
    "Intro\n\n```tsx\na\n```\n```rust\nb\n```\n```rust\nc\n```\n```tsx\nbad\n```\n",
  );
});

test("anti-pattern marker is removed without trailing newline while other comments stay", () => {
  expect(stripSampleMarkers("<!-- split -->\n\n<!-- anti-pattern -->")).toBe("<!-- split -->\n\n");
});

test("trailing spaces after markers are removed", () => {
  expect(stripSampleMarkers("<!-- sample: a.rs -->   \n<!-- anti-pattern -->\t\r\nkept\n")).toBe("kept\n");
});

test("multiple comments on one line are preserved", () => {
  const line = "<!-- sample: a.rs --> <!-- note -->\n";
  expect(stripSampleMarkers(line)).toBe(line);
});

test("markers inside fenced code blocks are preserved", () => {
  const source = [
    "```markdown",
    "<!-- sample: a.rs -->",
    "<!-- sample-pair: a.tsx | a.rs -->",
    "<!-- anti-pattern -->",
    "```",
    "<!-- anti-pattern -->",
    "```tsx",
    "bad",
    "```",
    "",
  ].join("\n");
  expect(stripSampleMarkers(source)).toBe(
    [
      "```markdown",
      "<!-- sample: a.rs -->",
      "<!-- sample-pair: a.tsx | a.rs -->",
      "<!-- anti-pattern -->",
      "```",
      "```tsx",
      "bad",
      "```",
      "",
    ].join("\n"),
  );
});

test("nested backtick and tilde fences guard markers until matching closer", () => {
  const source = [
    "````markdown",
    "```md",
    "<!-- sample: inner.rs -->",
    "```",
    "<!-- anti-pattern -->",
    "````",
    "~~~md",
    "<!-- sample: tilde.rs -->",
    "```",
    "<!-- anti-pattern -->",
    "~~~",
    "<!-- sample: outer.rs -->",
    "",
  ].join("\n");
  expect(stripSampleMarkers(source)).toBe(
    [
      "````markdown",
      "```md",
      "<!-- sample: inner.rs -->",
      "```",
      "<!-- anti-pattern -->",
      "````",
      "~~~md",
      "<!-- sample: tilde.rs -->",
      "```",
      "<!-- anti-pattern -->",
      "~~~",
      "",
    ].join("\n"),
  );
});

test("language prose directive blocks are preserved in copied markdown", () => {
  const source = ":::tsx\nUse `staleTime`.\n:::\n\n<!-- anti-pattern -->\n```tsx\nbad\n```\n";
  expect(stripSampleMarkers(source)).toBe(":::tsx\nUse `staleTime`.\n:::\n\n```tsx\nbad\n```\n");
});

test("copied pages start with their title and summary", () => {
  expect(pageMarkdown({ title: "Mutations", summary: "Write data.", body: "\nBody\n" })).toBe(
    "# Mutations\n\nWrite data.\n\nBody\n",
  );
});
