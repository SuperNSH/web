import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import {
  catalogCount,
  codeLibraries,
  installCommand,
  librariesByCategory,
  libraryBySlug,
  libraryCategories,
  libraryHomeHref,
  libraryTargets,
} from "#src/lib/library-registry";

export type ShowcaseId = "widgets" | "query" | "biometrics" | "webgpu" | "text-to-speech";

export interface HeroSample {
  value: string;
  label: string;
  file: string;
  lang: CodeLanguage;
  install: string;
  code: string;
}

const targetNames = new Intl.ListFormat("en").format(
  libraryTargets().map((target) => (target === "Web" ? "web" : target)),
);

export const landing = {
  head: {
    title: "supernsh · Libraries for Native Shell apps",
    description: `${catalogCount("MIT-licensed libraries")} for Native Shell apps, with docs for Rust and TSX in one place.`,
  },
  hero: {
    title: "Native libraries for Native Shell apps",
    lede: `${catalogCount("MIT-licensed libraries")} for ${targetNames}. Write Rust, TSX or both.`,
    primary: "Explore libraries",
    github: "GitHub",
    githubHref: "https://github.com/SuperNSH",
    samples: "Code samples by library",
  },
  libraries: {
    title: "Batteries included.",
    count: codeLibraries().length,
    tools: librariesByCategory("tools").length,
  },
  platforms: {
    title: `${libraryTargets().length} target platforms.`,
    total: codeLibraries().length,
    caption: "Each square is one library.",
  },
  closing: {
    title: "Start from nsh-starter and add the libraries your app needs.",
    primary: "Browse libraries",
    secondary: "Open nsh-starter",
  },
};

const heroSampleSources: readonly (readonly [string, string, "rust" | "tsx"])[] = [
  ["query", "Query", "tsx"],
  ["auth", "Auth", "rust"],
  ["widgets", "Widgets", "rust"],
  ["biometrics", "Biometrics", "rust"],
];

export function heroSamples(): HeroSample[] {
  return heroSampleSources.flatMap(([slug, label, preferred]) => {
    const lang = preferred === "rust" ? "rust" : "typescript";
    const examples = libraryBySlug(slug)?.examples ?? [];
    const sample = examples.find((entry) => entry.lang === lang) ?? examples[0];
    if (!sample) return [];
    return [{ value: slug, label, install: installCommand(slug, preferred), ...sampleFields(sample) }];
  });
}

function sampleFields({ file, lang, code }: { file: string; lang: CodeLanguage; code: string }) {
  return { file, lang, code };
}

const showcaseRoles: readonly (readonly [ShowcaseId, string])[] = [
  ["widgets", "Home-screen widgets, drawn natively"],
  ["query", "Cached data that refetches in place"],
  ["biometrics", "Face ID, Windows Hello, polkit"],
  ["webgpu", "Shaders and 3D through the WebGPU API"],
  ["text-to-speech", "Each platform's own speech engine"],
];

export function landingShowcase() {
  return showcaseRoles.map(([id, role]) => ({
    id,
    role,
    name: libraryBySlug(id)?.name ?? id,
    href: libraryHomeHref(id),
  }));
}

export function landingLibraryGroups() {
  return libraryCategories.map((category) => ({
    id: category.id,
    label: category.label,
    items: librariesByCategory(category.id).map((lib) => ({
      slug: lib.slug,
      name: lib.shortName,
      href: libraryHomeHref(lib.slug),
    })),
  }));
}

export function landingPlatforms() {
  const groups = libraryCategories
    .filter((category) => category.id !== "tools")
    .map((category) => librariesByCategory(category.id));
  return libraryTargets().map((target) => {
    const coverage = groups.map((group) =>
      group.map((lib) => ({ name: lib.name, supported: lib.targets.includes(target) })),
    );
    return { target, coverage, count: coverage.flat().filter((cell) => cell.supported).length };
  });
}

export function landingLanguages() {
  return [
    {
      id: "rust",
      name: "Rust",
      count: codeLibraries().filter((lib) => lib.packages.crates.length > 0).length,
      command: installCommand("query", "rust"),
    },
    {
      id: "tsx",
      name: "TSX",
      count: codeLibraries().filter((lib) => lib.packages.imports.length > 0).length,
      command: installCommand("query", "tsx"),
    },
  ] as const;
}
