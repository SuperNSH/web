import type { BlogPostEntry } from "#src/lib/blog";

export function postMarkdown(post: Pick<BlogPostEntry, "sections">): string {
  return post.sections
    .flatMap((section) => [
      `## ${section.heading}`,
      ...section.paragraphs,
      ...(section.code ? [`\`\`\`${section.code.lang}\n${section.code.code}\n\`\`\``] : []),
    ])
    .join("\n\n");
}
