export interface ReadmeRepo {
  repo: string;
  branch: string;
}

const ABSOLUTE_TARGET = /^(https?:|data:|mailto:|tel:|#|\/)/;
const MARKDOWN_LINKED_IMAGE = /\[!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)\]\(([^)\s]+)\)/g;
const MARKDOWN_IMAGE = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const HTML_IMAGE = /<img\b[^>]*>/gi;
const MARKDOWN_LINK = /(\[[^\]]*\])\(([^)\s]+)\)/g;

function repoUrl(target: string, { repo, branch }: ReadmeRepo): string {
  const clean = target.replace(/^\.\//, "");
  if (clean.startsWith("../")) {
    const sibling = clean.replace(/^\.\.\//, "").split("/")[0];
    return `https://github.com/SuperNSH/${sibling}`;
  }
  return `https://github.com/${repo}/blob/${branch}/${clean}`;
}

function imageName(alt: string, target: string): string {
  const text = alt.trim();
  return text === "" ? target.slice(target.lastIndexOf("/") + 1) : text;
}

export function rewriteRepoRelativeLinks(markdown: string, lib: ReadmeRepo): string {
  return markdown
    .replace(MARKDOWN_LINKED_IMAGE, (match, alt: string, image: string, link: string) =>
      ABSOLUTE_TARGET.test(image) ? match : `[${imageName(alt, image)}](${link})`,
    )
    .replace(MARKDOWN_IMAGE, (match, alt: string, image: string) =>
      ABSOLUTE_TARGET.test(image) ? match : `[${imageName(alt, image)}](${repoUrl(image, lib)})`,
    )
    .replace(HTML_IMAGE, (tag) => {
      const src = tag.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1];
      return src === undefined || ABSOLUTE_TARGET.test(src) ? tag : "";
    })
    .replace(MARKDOWN_LINK, (match, label: string, target: string) =>
      ABSOLUTE_TARGET.test(target) ? match : `${label}(${repoUrl(target, lib)})`,
    );
}
