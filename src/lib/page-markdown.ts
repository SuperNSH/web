const SAMPLE_MARKER = /^<!--\s*(?:sample(?:-pair)?:(?:(?!-->).)*|anti-pattern\s*)-->[ \t]*(?:\r?\n|$)/;
const OPEN_FENCE = /^ {0,3}(`{3,}|~{3,})/;

function isInlineBackticks(line: string, open: RegExpExecArray): boolean {
  return open[1][0] === "`" && line.slice(open[0].length).includes("`");
}

function closingFence(line: string, fence: string): boolean {
  const match = /^ {0,3}(`+|~+)[ \t]*\r?\n?$/.exec(line);
  return Boolean(match && match[1][0] === fence[0] && match[1].length >= fence.length);
}

export function stripSampleMarkers(markdown: string): string {
  const lines = markdown.match(/[^\n]*\n|[^\n]+/g) ?? [];
  const out: string[] = [];
  let fence = "";
  for (const line of lines) {
    if (fence) {
      out.push(line);
      if (closingFence(line, fence)) fence = "";
      continue;
    }
    const open = OPEN_FENCE.exec(line);
    if (open && !isInlineBackticks(line, open)) {
      fence = open[1];
      out.push(line);
      continue;
    }
    if (!SAMPLE_MARKER.test(line)) out.push(line);
  }
  return out.join("");
}

export function pageMarkdown(page: { title: string; summary: string; body: string }): string {
  return [`# ${page.title}`, page.summary, page.body.trim()].filter(Boolean).join("\n\n") + "\n";
}
