import {
  brandDirectiveHandlers,
  type DirectiveNode,
  type DirectiveState,
} from "@hmziqrs/brand-core/markdown/directive";
import { brandRemarkPlugins } from "@hmziqrs/brand-core/markdown/processor";
import type { Lang } from "./code-tabs";

const remarkPlugins = brandRemarkPlugins();
const remarkDirective = remarkPlugins[1];
const directiveSource = remarkPlugins[2];
if (typeof remarkDirective !== "function" || typeof directiveSource !== "function") {
  throw new Error("brandRemarkPlugins tuple layout changed");
}

const LABELS: Record<Lang, string> = { tsx: "TSX", rust: "Rust" };
const NO_SCRIPT_ONLY = "[[data-preferred-lang]_&]:hidden";
const CODE_CONTENT = /<(pre|code)\b[^>]*>[\s\S]*?<\/\1>/gi;
const COPY_ATTR = /\bdata-copy-text="[^"]*"/gi;
const LANG_TABS = /<div\b[^>]*\bdata-lang-tabs(?:="")?(?=[\s>])/i;
const LANG_PROSE_TSX = /<div\b(?=[^>]*\bdata-lang-prose(?:="")?(?=[\s>]))(?=[^>]*\bdata-lang="tsx")[^>]*>/i;
const LANG_PROSE_RUST = /<div\b(?=[^>]*\bdata-lang-prose(?:="")?(?=[\s>]))(?=[^>]*\bdata-lang="rust")[^>]*>/i;

const isLang = (name: string): name is Lang => name === "tsx" || name === "rust";

interface PositionedNode {
  type: string;
  name?: string;
  children?: PositionedNode[];
  position?: {
    start: { line: number; offset?: number };
    end: { line: number; offset?: number };
  };
}

function fenceLength(source: string, offset: number): number {
  let count = 0;
  while (source[offset + count] === ":") count += 1;
  return count;
}

function isClosedDirective(source: string, startOffset: number, endOffset: number): boolean {
  const openLen = fenceLength(source, startOffset);
  if (openLen < 3) return false;
  const lineStart = source.lastIndexOf("\n", Math.max(0, endOffset - 1)) + 1;
  const endLine = source.slice(lineStart, endOffset);
  const match = /^(?:[ \t>]*)(:+)[ \t]*\r?$/.exec(endLine);
  return Boolean(match && match[1].length >= openLen);
}

function checkUnclosedLangDirectives(node: PositionedNode, source: string, filePath?: string): void {
  if (node.type === "containerDirective" && typeof node.name === "string") {
    const name = node.name.toLowerCase();
    const startOffset = node.position?.start.offset;
    const endOffset = node.position?.end.offset;
    if (
      isLang(name) &&
      startOffset !== undefined &&
      endOffset !== undefined &&
      !isClosedDirective(source, startOffset, endOffset)
    ) {
      const line = node.position?.start.line ?? 1;
      const location = filePath ? `${filePath}:${line}` : `line ${line}`;
      throw new Error(`Unclosed :::${name} directive at ${location}`);
    }
  }
  for (const child of node.children ?? []) {
    checkUnclosedLangDirectives(child, source, filePath);
  }
}

export function remarkCheckLangDirectives() {
  return (tree: PositionedNode, file: { value?: string | Uint8Array; path?: string }) => {
    const source = typeof file.value === "string" ? file.value : new TextDecoder().decode(file.value);
    checkUnclosedLangDirectives(tree, source, file.path);
  };
}

export const langProseRemarkPlugins = [remarkDirective, directiveSource, remarkCheckLangDirectives] as const;

export function containerDirective(state: DirectiveState, node: DirectiveNode) {
  const name = node.name.toLowerCase();
  if (!isLang(name)) return brandDirectiveHandlers.containerDirective(state, node);
  return {
    type: "element" as const,
    tagName: "div",
    properties: {
      dataLangProse: "",
      dataLang: name,
    },
    children: [
      {
        type: "element" as const,
        tagName: "div",
        properties: {
          dataLangProseLabel: "",
          dataPagefindIgnore: "",
          class: `text-xs font-medium text-muted-foreground ${NO_SCRIPT_ONLY}`,
        },
        children: [{ type: "text" as const, value: LABELS[name] }],
      },
      ...state.all(node as never),
    ],
  };
}

export function hasLanguageToggle(html: string): boolean {
  const outsideCode = html.replace(CODE_CONTENT, "").replace(COPY_ATTR, "");
  if (LANG_TABS.test(outsideCode)) return true;
  return LANG_PROSE_TSX.test(outsideCode) && LANG_PROSE_RUST.test(outsideCode);
}
