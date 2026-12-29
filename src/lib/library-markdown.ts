import { libraryDocHref, libraryRepoUrl, type LibraryRegistryEntry } from "#src/lib/library-registry";

export interface LibraryDocLink {
  slug: string;
  title: string;
}

const list = (items: readonly string[]) => items.map((item) => `- ${item}`).join("\n");

export function libraryMarkdown(lib: LibraryRegistryEntry, docs: readonly LibraryDocLink[]): string {
  const installs = [...new Set(Object.values(lib.install))].filter(Boolean);
  const blocks = [
    list([
      `Version: ${lib.version}`,
      ...(lib.targets.length > 0 ? [`Platforms: ${lib.targets.join(", ")}`] : []),
      `Source: ${libraryRepoUrl(lib)}`,
    ]),
    ...(installs.length > 0 ? ["## Install", `\`\`\`bash\n${installs.join("\n")}\n\`\`\``] : []),
    ...(lib.features.length > 0
      ? ["## Features", list(lib.features.map((feature) => `**${feature.title}:** ${feature.body}`))]
      : []),
    ...lib.examples.flatMap((sample) => [`## ${sample.label}`, `\`\`\`${sample.lang}\n${sample.code}\n\`\`\``]),
    ...(docs.length > 0
      ? ["## Documentation", list(docs.map((doc) => `[${doc.title}](${libraryDocHref(lib.slug, doc.slug)})`))]
      : []),
  ];
  return blocks.join("\n\n");
}
