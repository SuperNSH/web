import { tabStrip, tabStripItem } from "@hmziqrs/brand-core/recipes";

export type Lang = "tsx" | "rust";

export interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const LABELS: Record<Lang, string> = { tsx: "TSX", rust: "Rust" };
const ORDER: readonly Lang[] = ["tsx", "rust"];

const FENCE_LANGS: Record<string, Lang> = {
  ts: "tsx",
  tsx: "tsx",
  typescript: "tsx",
  rust: "rust",
  rs: "rust",
};

const PANEL_HIDDEN: Record<Lang, string> = {
  tsx: "[[data-preferred-lang=rust]_&]:hidden",
  rust: "[[data-preferred-lang=tsx]_&]:hidden",
};

const SCRIPT_ONLY_LIST = "hidden [[data-preferred-lang]_&]:inline-flex";
const NO_SCRIPT_ONLY = "[[data-preferred-lang]_&]:hidden";

function element(
  tagName: string,
  properties: Record<string, unknown>,
  children: HastNode[] = [],
): HastNode {
  return { type: "element", tagName, properties, children };
}

function text(value: string): HastNode {
  return { type: "text", value };
}

function classNames(node: HastNode): string[] {
  const value = node.properties?.className ?? node.properties?.class;
  if (Array.isArray(value)) return value.map(String);
  return typeof value === "string" ? value.split(/\s+/).filter(Boolean) : [];
}

function fenceLang(node: HastNode): Lang | undefined {
  if (node.tagName !== "pre") return undefined;
  const code = node.children?.[0];
  if (code?.tagName !== "code") return undefined;
  const language = classNames(code).find((name) => name.startsWith("language-"));
  return language ? FENCE_LANGS[language.slice(9)] : undefined;
}

const isBlank = (node: HastNode) => node.type === "text" && !node.value?.trim();

function nextIndex(children: readonly HastNode[], from: number): number {
  let index = from + 1;
  while (index < children.length && isBlank(children[index])) index += 1;
  return index;
}

function markPairs(node: HastNode): void {
  const children = node.children;
  if (!children) return;
  for (let i = 0; i < children.length; i += 1) {
    const first = fenceLang(children[i]);
    if (!first) {
      markPairs(children[i]);
      continue;
    }
    const j = nextIndex(children, i);
    const second = j < children.length ? fenceLang(children[j]) : undefined;
    if (!second || second === first) continue;
    const pair = [
      { lang: first, pre: children[i] },
      { lang: second, pre: children[j] },
    ].sort((a, b) => ORDER.indexOf(a.lang) - ORDER.indexOf(b.lang));
    children.splice(
      i,
      j - i + 1,
      element(
        "div",
        { dataLangTabs: pair.map((item) => item.lang).join(" ") },
        pair.map((item) => item.pre),
      ),
    );
  }
}

function find(node: HastNode, match: (candidate: HastNode) => boolean): HastNode | undefined {
  if (match(node)) return node;
  for (const child of node.children ?? []) {
    const hit = find(child, match);
    if (hit) return hit;
  }
  return undefined;
}

function textContent(node: HastNode): string {
  return node.value ?? (node.children ?? []).map(textContent).join("");
}

function panel(block: HastNode, lang: Lang, id: string): HastNode {
  const pre = find(block, (node) => node.tagName === "pre");
  const button = find(block, (node) => node.properties?.dataSlot === "copy-button");
  if (!pre || !button) throw new Error("code-tabs must run around the kit code-meta plugin");
  const title = find(block, (node) => node.tagName === "span" && Boolean(textContent(node)) && !find(node, (child) => child.tagName === "code"));
  const bar = block.children?.[0];
  const heading = bar && title && find(bar, (node) => node === title) ? textContent(title) : "";
  pre.properties = {
    ...pre.properties,
    dir: "ltr",
    class: `min-w-0 flex-1 ${classNames(pre).join(" ")}`,
  };
  button.properties = { ...button.properties, class: "shrink-0 rounded-card-inner" };
  return element(
    "div",
    {
      role: "tabpanel",
      id: `${id}-panel-${lang}`,
      ariaLabelledBy: [`${id}-tab-${lang}`],
      tabIndex: 0,
      dataValue: lang,
      dataLang: lang,
      class: `outline-none ${PANEL_HIDDEN[lang]}`,
    },
    [
      heading
        ? element("div", { class: "px-4 pt-3 text-xs text-muted-foreground" }, [text(heading)])
        : element("div", { class: `px-4 pt-3 text-xs text-muted-foreground ${NO_SCRIPT_ONLY}` }, [
            text(LABELS[lang]),
          ]),
      element("div", { class: "flex items-start" }, [
        pre,
        element("div", { class: "shrink-0 p-2" }, [button]),
      ]),
    ],
  );
}

function tabGroup(marker: HastNode, langs: readonly Lang[], id: string): HastNode {
  const blocks = (marker.children ?? []).filter((child) => child.type === "element");
  const tabs = langs.map((lang, index) =>
    element(
      "button",
      {
        type: "button",
        role: "tab",
        id: `${id}-tab-${lang}`,
        ariaSelected: index === 0 ? "true" : "false",
        ariaControls: [`${id}-panel-${lang}`],
        tabIndex: index === 0 ? 0 : -1,
        dataSlot: "tab-strip-item",
        dataValue: lang,
        dataLang: lang,
        class: tabStripItem.segmented,
      },
      [text(LABELS[lang])],
    ),
  );
  const listClass = tabStrip.segmented.replace(/(^| )inline-flex(?= |$)/, `$1${SCRIPT_ONLY_LIST}`);
  return element(
    "div",
    {
      dataSlot: "code-block",
      dataLangTabs: "",
      class: "relative overflow-hidden rounded-card border",
    },
    [
      element(
        "div",
        {
          dataSlot: "tab-strip",
          dataVariant: "segmented",
          dataTabStripDriver: "panel",
          dataValue: langs[0],
          class: "flex flex-col gap-0 p-2",
        },
        [
          element("div", { role: "tablist", ariaLabel: "Language", class: listClass }, tabs),
          ...langs.map((lang, index) => panel(blocks[index], lang, id)),
        ],
      ),
    ],
  );
}

export function rehypeMarkCodeTabs() {
  return (tree: HastNode) => markPairs(tree);
}

export function rehypeBuildCodeTabs() {
  return (tree: HastNode) => {
    let count = 0;
    const walk = (node: HastNode) => {
      const children = node.children;
      if (!children) return;
      children.forEach((child, index) => {
        const marker = child.properties?.dataLangTabs;
        if (typeof marker === "string" && marker) {
          count += 1;
          children[index] = tabGroup(child, marker.split(" ") as Lang[], `lang-tabs-${count}`);
          return;
        }
        walk(child);
      });
    };
    walk(tree);
  };
}
